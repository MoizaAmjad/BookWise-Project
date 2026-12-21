import { PrismaClient } from "@prisma/client";

const prismaGlobal = globalThis as typeof globalThis & { bookwisePrisma?: PrismaClient };

export const prisma = prismaGlobal.bookwisePrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") prismaGlobal.bookwisePrisma = prisma;
