import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/auth";

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user;
}

export async function requireRole(role: Role) {
  const user = await requireUser();
  if (user.role !== role) redirect("/forbidden");
  return user;
}

export async function requireApiUser() {
  const session = await auth();
  if (!session?.user?.id) return { user: null, response: NextResponse.json({ error: "Sign in is required." }, { status: 401 }) };
  return { user: session.user, response: null };
}

export async function requireApiRole(role: Role) {
  const result = await requireApiUser();
  if (!result.user) return result;
  if (result.user.role !== role) return { user: null, response: NextResponse.json({ error: "You do not have access to this resource." }, { status: 403 }) };
  return result;
}
