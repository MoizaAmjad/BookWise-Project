import { NextResponse } from "next/server";
import { z } from "zod";
import { resetPasswordWithToken } from "@/lib/security/tokens";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "This reset link is invalid or expired." }, { status: 400 });
  }
  const parsed = z.object({ token: z.string().min(20).max(128), password: z.string().min(8).max(256) }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a password with at least 8 characters and use a valid reset link." }, { status: 400 });
  const changed = await resetPasswordWithToken(parsed.data.token, parsed.data.password);
  if (!changed) return NextResponse.json({ error: "This reset link is invalid or expired." }, { status: 400 });
  return NextResponse.json({ message: "Your password has been updated. Sign in with your new password." });
}
