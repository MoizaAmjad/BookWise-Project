import type { Role } from "@prisma/client";

export function roleForProtectedPath(pathname: string): Role | null {
  if (pathname === "/account" || pathname.startsWith("/account/")) return "CUSTOMER";
  if (pathname === "/stylist" || pathname.startsWith("/stylist/")) return "STYLIST";
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "ADMIN";
  return null;
}

export function roleCanAccessPath(pathname: string, role: Role): boolean {
  const requiredRole = roleForProtectedPath(pathname);
  return requiredRole === null || requiredRole === role;
}
