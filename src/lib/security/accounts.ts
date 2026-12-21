import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/database/client";
import { sendActionEmail } from "@/lib/security/email";
import { hashPassword } from "@/lib/security/passwords";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { createOneTimeToken } from "@/lib/security/tokens";

const verifyLifetimeMs = 24 * 60 * 60 * 1000;
const resetLifetimeMs = 60 * 60 * 1000;
const minute = 60 * 1000;

export async function registerCustomer(input: { name: string; email: string; password: string; phone?: string }, ip: string) {
  const email = input.email.trim().toLowerCase();
  const limits = await Promise.all([
    consumeRateLimit(`register:ip:${ip}`, 10, 15 * minute),
    consumeRateLimit(`register:email:${email}`, 5, 60 * minute),
  ]);
  if (limits.some((limit) => !limit.allowed)) return { kind: "limited" as const };

  const passwordHash = await hashPassword(input.password);
  try {
    const user = await prisma.user.create({
      data: {
        name: input.name.trim(),
        email,
        passwordHash,
        phone: input.phone?.trim() || null,
        role: "CUSTOMER",
      },
      select: { id: true, email: true, name: true },
    });
    const token = await createOneTimeToken(user.id, "EMAIL_VERIFY", verifyLifetimeMs);
    const actionUrl = `${process.env.APP_URL ?? "http://localhost:3000"}/verify-email?token=${encodeURIComponent(token)}`;
    const sent = await sendActionEmail({ to: user.email, subject: "Verify your BookWise email", actionUrl });
    return { kind: "created" as const, emailSent: sent };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { kind: "exists" as const };
    return { kind: "unavailable" as const };
  }
}

export async function requestPasswordReset(emailInput: string, ip: string) {
  const email = emailInput.trim().toLowerCase();
  const limits = await Promise.all([
    consumeRateLimit(`reset:ip:${ip}`, 20, 60 * minute),
    consumeRateLimit(`reset:email:${email}`, 5, 60 * minute),
  ]);
  if (limits.some((limit) => !limit.allowed)) return { limited: true };

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true } });
  if (!user) return { limited: false };
  const token = await createOneTimeToken(user.id, "PASSWORD_RESET", resetLifetimeMs);
  const actionUrl = `${process.env.APP_URL ?? "http://localhost:3000"}/reset-password?token=${encodeURIComponent(token)}`;
  await sendActionEmail({ to: user.email, subject: "Reset your BookWise password", actionUrl });
  return { limited: false };
}
