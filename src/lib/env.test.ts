import { describe, expect, it } from "vitest";
import { getServerEnv } from "@/lib/env";

describe("server environment", () => {
  it("rejects startup with a clear message when DATABASE_URL is missing", () => {
    expect(() => getServerEnv({ AUTH_SECRET: "x".repeat(32) })).toThrow(/DATABASE_URL/);
  });

  it("accepts the required configuration and supplies salon defaults", () => {
    const env = getServerEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/bookwise",
      AUTH_SECRET: "x".repeat(32),
    });
    expect(env.SALON_TIMEZONE).toBe("Asia/Karachi");
    expect(env.CURRENCY).toBe("PKR");
  });
});
