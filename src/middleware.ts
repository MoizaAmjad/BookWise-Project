import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";
import { roleCanAccessPath } from "@/lib/security/authorization";

const { auth: withAuth } = NextAuth(authConfig);

export default withAuth((request) => {
  const path = request.nextUrl.pathname;
  const role = request.auth?.user?.role;
  if (!role) {
    const login = new URL("/login", request.nextUrl.origin);
    login.searchParams.set("returnTo", path);
    return NextResponse.redirect(login);
  }

  if (!roleCanAccessPath(path, role)) return NextResponse.redirect(new URL("/forbidden", request.nextUrl.origin));
  return NextResponse.next();
});

export const config = { matcher: ["/account/:path*", "/stylist/:path*", "/admin/:path*"] };
