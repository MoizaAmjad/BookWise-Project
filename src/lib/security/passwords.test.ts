import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/security/passwords";

describe("password hashing", () => {
  it("stores a salted scrypt hash and verifies only the matching password", async () => {
    const password = "correct horse battery staple";
    const hash = await hashPassword(password);
    expect(hash).not.toContain(password);
    expect(hash).toMatch(/^scrypt\$v1\$16384\$/);
    expect(await verifyPassword(password, hash)).toBe(true);
    expect(await verifyPassword("different password", hash)).toBe(false);
  });

  it("rejects malformed and legacy seed hashes safely", async () => {
    await expect(verifyPassword("password123", "not-a-hash")).resolves.toBe(false);
    await expect(verifyPassword("password123", "scrypt$deadbeef$deadbeef")).resolves.toBe(false);
  });
});
