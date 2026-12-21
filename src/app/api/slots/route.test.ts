import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/slots/route";

describe("GET /api/slots validation", () => {
  it.each([
    "",
    "?service=not-a-uuid&staff=ANY&date=2026-12-21",
    "?service=00000000-0000-4000-8000-000000000001&staff=ANY&date=2026-02-30",
    "?service=00000000-0000-4000-8000-000000000001&staff=invalid&date=2026-12-21",
  ])("returns a clear 400 for invalid parameters (%s)", async (query) => {
    const response = await GET(new Request(`http://localhost/api/slots${query}`));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: expect.stringContaining("valid service") });
  });
});
