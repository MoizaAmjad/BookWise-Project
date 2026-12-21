import { NextResponse } from "next/server";
import { z } from "zod";
import { requestPasswordReset } from "@/lib/security/accounts";
import { requestAddress } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  const parsed = z.object({ email: z.string().trim().email().max(320) }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  const result = await requestPasswordReset(parsed.data.email, requestAddress(request));
  if (result.limited) return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  return NextResponse.json({ message: "If an account matches that email, a password reset link has been sent." });
}
