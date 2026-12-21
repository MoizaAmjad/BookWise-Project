import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/database/client";
import { verifyPassword } from "@/lib/security/passwords";
import { consumeRateLimit, requestAddress } from "@/lib/security/rate-limit";

const credentialsSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(1).max(256),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const email = parsed.data.email.trim().toLowerCase();
        try {
          const ip = requestAddress(request);
          const limits = await Promise.all([
            consumeRateLimit(`login:ip:${ip}`, 30, 15 * 60 * 1000),
            consumeRateLimit(`login:email:${email}`, 8, 15 * 60 * 1000),
          ]);
          if (limits.some((limit) => !limit.allowed)) return null;
          const user = await prisma.user.findUnique({ where: { email } });
          if (!user || !user.emailVerifiedAt || !(await verifyPassword(parsed.data.password, user.passwordHash))) return null;
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
          };
        } catch {
          return null;
        }
      },
    }),
  ],
});
