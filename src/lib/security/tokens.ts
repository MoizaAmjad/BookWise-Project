import { createHash, randomBytes } from "node:crypto";
import type { VerificationPurpose } from "@prisma/client";
import { prisma } from "@/lib/database/client";
import { hashPassword } from "@/lib/security/passwords";

export function hashOneTimeToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createOneTimeToken(userId: string, purpose: VerificationPurpose, lifetimeMs: number): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await prisma.$transaction(async (tx) => {
    await tx.verificationToken.deleteMany({ where: { userId, purpose } });
    await tx.verificationToken.create({
      data: { userId, purpose, tokenHash: hashOneTimeToken(token), expiresAt: new Date(Date.now() + lifetimeMs) },
    });
  });
  return token;
}

export async function verifyEmailToken(token: string): Promise<boolean> {
  const tokenHash = hashOneTimeToken(token);
  return prisma.$transaction(async (tx) => {
    const record = await tx.verificationToken.findUnique({ where: { tokenHash } });
    if (!record || record.purpose !== "EMAIL_VERIFY" || record.expiresAt <= new Date()) return false;
    const consumed = await tx.verificationToken.deleteMany({ where: { id: record.id, expiresAt: { gt: new Date() } } });
    if (consumed.count !== 1) return false;
    await tx.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } });
    return true;
  });
}

export async function resetPasswordWithToken(token: string, password: string): Promise<boolean> {
  const tokenHash = hashOneTimeToken(token);
  const passwordHash = await hashPassword(password);
  return prisma.$transaction(async (tx) => {
    const record = await tx.verificationToken.findUnique({ where: { tokenHash } });
    if (!record || record.purpose !== "PASSWORD_RESET" || record.expiresAt <= new Date()) return false;
    const consumed = await tx.verificationToken.deleteMany({ where: { id: record.id, expiresAt: { gt: new Date() } } });
    if (consumed.count !== 1) return false;
    await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
    await tx.verificationToken.deleteMany({ where: { userId: record.userId, purpose: "PASSWORD_RESET" } });
    return true;
  });
}
