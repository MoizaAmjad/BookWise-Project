import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  AUTH_SECRET: z.string().min(32),
  APP_URL: z.string().url().default("http://localhost:3000"),
  SALON_TIMEZONE: z.string().default("Asia/Karachi"),
  CURRENCY: z.string().length(3).default("PKR"),
});

export function getServerEnv(source: Record<string, string | undefined> = process.env) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const missing = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`BookWise cannot start: check required environment variables (${missing}).`);
  }
  return result.data;
}
