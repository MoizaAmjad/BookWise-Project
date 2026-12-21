import { createHash } from "node:crypto";
import { prisma } from "@/lib/database/client";

function hashKey(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

export async function consumeRateLimit(key: string, maximum: number, windowMs: number, now = new Date()) {
  const keyHash = hashKey(key);
  const windowEnds = new Date(now.getTime() + windowMs);
  await prisma.rateLimitBucket.upsert({
    where: { keyHash },
    update: {},
    create: { keyHash, attempts: 0, windowEnds },
  });

  const increment = await prisma.rateLimitBucket.updateMany({
    where: { keyHash, windowEnds: { gt: now }, attempts: { lt: maximum } },
    data: { attempts: { increment: 1 }, updatedAt: now },
  });
  if (increment.count === 1) return { allowed: true, retryAfterSeconds: 0 };

  const reset = await prisma.rateLimitBucket.updateMany({
    where: { keyHash, windowEnds: { lte: now } },
    data: { attempts: 1, windowEnds, updatedAt: now },
  });
  if (reset.count === 1) return { allowed: true, retryAfterSeconds: 0 };

  const bucket = await prisma.rateLimitBucket.findUnique({ where: { keyHash }, select: { windowEnds: true } });
  const retryAfterSeconds = bucket ? Math.max(1, Math.ceil((bucket.windowEnds.getTime() - now.getTime()) / 1000)) : Math.ceil(windowMs / 1000);
  return { allowed: false, retryAfterSeconds };
}

export function requestAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}
