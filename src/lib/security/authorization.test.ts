import { describe, expect, it } from "vitest";
import { roleCanAccessPath } from "@/lib/security/authorization";

describe("protected route role matrix", () => {
  it.each([
    ["CUSTOMER", "/account", true],
    ["CUSTOMER", "/account/bookings/123", true],
    ["CUSTOMER", "/stylist", false],
    ["CUSTOMER", "/admin", false],
    ["STYLIST", "/stylist", true],
    ["STYLIST", "/account", false],
    ["STYLIST", "/admin/settings", false],
    ["ADMIN", "/admin", true],
    ["ADMIN", "/admin/services", true],
    ["ADMIN", "/stylist", false],
    ["ADMIN", "/account", false],
  ] as const)("%s access to %s is %s", (role, path, allowed) => {
    expect(roleCanAccessPath(path, role)).toBe(allowed);
  });
});
