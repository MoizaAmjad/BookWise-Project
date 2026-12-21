import { createHash, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { hashPassword, verifyPassword } from "@/lib/security/passwords";
import { createOneTimeToken, hashOneTimeToken, resetPasswordWithToken, verifyEmailToken } from "@/lib/security/tokens";

const databaseUrl = process.env.DATABASE_URL_TEST;
if (databaseUrl) {
  const dbName = new URL(databaseUrl).pathname.replace(/^\//, "").toLowerCase();
  if (!dbName.includes("test")) throw new Error("DATABASE_URL_TEST must point to a database whose name contains 'test'.");
  process.env.DATABASE_URL = databaseUrl;
}

const integration = describe.skipIf(!databaseUrl);
let prisma: PrismaClient;
const runId = randomUUID().slice(0, 8);

async function createUser(label: string) {
  const passwordHash = await hashPassword("initial-password-123");
  return prisma.user.create({
    data: {
      name: `M2 ${label}`,
      email: `m2-${runId}-${label.toLowerCase()}@test.bookwise.local`,
      passwordHash,
      role: "CUSTOMER",
    },
  });
}

integration("M2 authentication integrity gate", () => {
  beforeAll(async () => {
    prisma = new PrismaClient();
    await prisma.$connect();
  });

  afterAll(async () => {
    if (prisma) await prisma.$disconnect();
  });

  it("stores only a one-way token hash and verifies an email token once", async () => {
    const user = await createUser("verify");
    const token = await createOneTimeToken(user.id, "EMAIL_VERIFY", 60_000);
    const stored = await prisma.verificationToken.findUniqueOrThrow({ where: { tokenHash: hashOneTimeToken(token) } });
    expect(stored.tokenHash).not.toBe(token);
    expect(stored.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    await expect(verifyEmailToken(token)).resolves.toBe(true);
    await expect(verifyEmailToken(token)).resolves.toBe(false);
    const updated = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(updated.emailVerifiedAt).toBeInstanceOf(Date);
  });

  it("resets a password once and rejects the old password afterwards", async () => {
    const user = await createUser("reset");
    const token = await createOneTimeToken(user.id, "PASSWORD_RESET", 60_000);
    await expect(resetPasswordWithToken(token, "updated-password-456")).resolves.toBe(true);
    const updated = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(await verifyPassword("updated-password-456", updated.passwordHash)).toBe(true);
    expect(await verifyPassword("initial-password-123", updated.passwordHash)).toBe(false);
    await expect(resetPasswordWithToken(token, "another-password-789")).resolves.toBe(false);
  });

  it("allows only one concurrent email verification to consume a token", async () => {
    const user = await createUser("concurrent");
    const token = await createOneTimeToken(user.id, "EMAIL_VERIFY", 60_000);
    const results = await Promise.all([verifyEmailToken(token), verifyEmailToken(token)]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it("enforces the configured request count and opens a new window after expiry", async () => {
    const key = `m2-test:${runId}`;
    const now = new Date("2099-01-01T00:00:00.000Z");
    await expect(consumeRateLimit(key, 2, 60_000, now)).resolves.toMatchObject({ allowed: true });
    await expect(consumeRateLimit(key, 2, 60_000, now)).resolves.toMatchObject({ allowed: true });
    const blocked = await consumeRateLimit(key, 2, 60_000, now);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(60);
    await expect(consumeRateLimit(key, 2, 60_000, new Date(now.getTime() + 60_001))).resolves.toMatchObject({ allowed: true });
    const bucket = await prisma.rateLimitBucket.findUniqueOrThrow({ where: { keyHash: createHash("sha256").update(key).digest("hex") } });
    expect(bucket.attempts).toBe(1);
  });

  it("does not consume expired verification tokens", async () => {
    const user = await createUser("expired");
    const token = await createOneTimeToken(user.id, "EMAIL_VERIFY", 60_000);
    await prisma.verificationToken.update({ where: { tokenHash: hashOneTimeToken(token) }, data: { expiresAt: new Date(Date.now() - 1) } });
    await expect(verifyEmailToken(token)).resolves.toBe(false);
    const unchanged = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(unchanged.emailVerifiedAt).toBeNull();
  });
});
