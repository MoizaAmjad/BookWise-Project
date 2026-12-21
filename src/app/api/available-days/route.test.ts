import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/available-days/route";

describe("GET /api/available-days validation", () => {
  it.each(["", "?service=bad&staff=ANY&month=2026-12", "?service=00000000-0000-4000-8000-000000000001&staff=ANY&month=2026-13", "?service=00000000-0000-4000-8000-000000000001&staff=bad&month=2026-12"])("returns a clear 400 for invalid parameters (%s)", async (query) => {
    const response = await GET(new Request(`http://localhost/api/available-days${query}`));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: expect.stringContaining("valid service") });
  });
});
