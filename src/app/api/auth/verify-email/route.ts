import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyEmailToken } from "@/lib/security/tokens";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "This verification link is invalid or expired." }, { status: 400 });
  }
  const parsed = z.object({ token: z.string().min(20).max(128) }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "This verification link is invalid or expired." }, { status: 400 });
  const verified = await verifyEmailToken(parsed.data.token);
  if (!verified) return NextResponse.json({ error: "This verification link is invalid or expired." }, { status: 400 });
  return NextResponse.json({ message: "Your email is verified. You can sign in now." });
}
