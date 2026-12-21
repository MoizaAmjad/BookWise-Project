import { NextResponse } from "next/server";
import { z } from "zod";
import { registerCustomer } from "@/lib/security/accounts";
import { requestAddress } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(320),
  password: z.string().min(8).max(256),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter valid registration details." }, { status: 400 });
  }
  const input = registerSchema.safeParse(body);
  if (!input.success) return NextResponse.json({ error: "Enter a name, valid email, and password with at least 8 characters." }, { status: 400 });

  const result = await registerCustomer(input.data, requestAddress(request));
  if (result.kind === "limited") return NextResponse.json({ error: "Too many attempts. Try again shortly." }, { status: 429 });
  if (result.kind === "exists") return NextResponse.json({ error: "An account with this email is already registered." }, { status: 409 });
  if (result.kind === "unavailable") return NextResponse.json({ error: "We could not create your account. Please try again." }, { status: 503 });
  if (!result.emailSent) return NextResponse.json({ error: "Your account was created, but email delivery is not configured yet." }, { status: 503 });
  return NextResponse.json({ message: "Check your email for a verification link." }, { status: 201 });
}
