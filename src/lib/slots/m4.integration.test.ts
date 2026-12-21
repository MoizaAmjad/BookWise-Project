import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/database/client";
import { getAvailableDays, getAvailableSlots } from "@/lib/slots/service";

const databaseUrl = process.env.DATABASE_URL_TEST;
if (databaseUrl) {
  const databaseName = new URL(databaseUrl).pathname.replace(/^\//, "").toLowerCase();
  if (!databaseName.includes("test")) throw new Error("DATABASE_URL_TEST must point to a database whose name contains 'test'.");
  process.env.DATABASE_URL = databaseUrl;
}

const integration = describe.skipIf(!databaseUrl);

integration("M4 slot API data integration gate", () => {
  it("calculates database-backed slots and available calendar days for a linked stylist", async () => {
    const service = await prisma.service.findUniqueOrThrow({ where: { name: "Haircut & Styling" }, include: { staff: { include: { staff: true } } } });
    const staffId = service.staff.find(({ staff }) => staff.active)?.staffId;
    expect(staffId).toBeDefined();
    const slots = await getAvailableSlots(service.id, staffId!, "2027-01-04", new Date("2026-12-01T00:00:00Z"));
    expect(slots[0]?.startAt.toISOString()).toBe("2027-01-04T04:00:00.000Z");
    expect(slots.at(-1)?.startAt.toISOString()).toBe("2027-01-04T11:00:00.000Z");
    await expect(getAvailableDays(service.id, staffId!, "2027-01", new Date("2026-12-01T00:00:00Z"))).resolves.toContain("2027-01-04");
  });
});
