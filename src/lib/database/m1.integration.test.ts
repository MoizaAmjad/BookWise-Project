import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Prisma, PrismaClient } from "@prisma/client";

const databaseUrl = process.env.DATABASE_URL_TEST;
if (databaseUrl) {
  const dbName = new URL(databaseUrl).pathname.replace(/^\//, "").toLowerCase();
  if (!dbName.includes("test")) throw new Error("DATABASE_URL_TEST must point to a database whose name contains 'test'.");
  process.env.DATABASE_URL = databaseUrl;
}

const integration = describe.skipIf(!databaseUrl);
let prisma: PrismaClient;
const runId = randomUUID().slice(0, 8);

async function makeStylistAndService(label: string) {
  const user = await prisma.user.create({
    data: { name: `M1 ${label}`, email: `m1-${runId}-${label.toLowerCase()}@test.bookwise.local`, passwordHash: "test-only", role: "STYLIST" },
  });
  const staff = await prisma.staff.create({ data: { userId: user.id } });
  const service = await prisma.service.create({
    data: { name: `M1 ${runId} ${label}`, category: "HAIR", description: "M1 database integration fixture", durationMinutes: 60, price: new Prisma.Decimal("1500.50") },
  });
  await prisma.staffService.create({ data: { staffId: staff.id, serviceId: service.id } });
  return { staff, service };
}

async function createBooking(staffId: string, serviceId: string, startAt: string, status: "PENDING" | "CONFIRMED" | "CANCELLED" = "CONFIRMED") {
  const start = new Date(startAt);
  return prisma.booking.create({
    data: {
      referenceNumber: `M1-${randomUUID().replaceAll("-", "").slice(0, 16)}`,
      staffId,
      serviceId,
      startAt: start,
      endAt: new Date(start.getTime() + 60 * 60 * 1000),
      status,
      quotedPrice: new Prisma.Decimal("1500.50"),
    },
  });
}

integration("M1 PostgreSQL integrity gate", () => {
  beforeAll(async () => {
    prisma = new PrismaClient();
    await prisma.$connect();
  });

  afterAll(async () => {
    if (prisma) await prisma.$disconnect();
  });

  it("rejects two simultaneous active bookings that overlap for the same stylist", async () => {
    const { staff, service } = await makeStylistAndService("Concurrent");
    const results = await Promise.allSettled([
      createBooking(staff.id, service.id, "2099-05-05T10:00:00.000Z", "CONFIRMED"),
      createBooking(staff.id, service.id, "2099-05-05T10:00:00.000Z", "PENDING"),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
  });

  it("accepts adjacent bookings with no overlap", async () => {
    const { staff, service } = await makeStylistAndService("Adjacent");
    await createBooking(staff.id, service.id, "2099-05-06T10:00:00.000Z");
    await expect(createBooking(staff.id, service.id, "2099-05-06T11:00:00.000Z")).resolves.toMatchObject({ status: "CONFIRMED" });
  });

  it("allows overlaps for different stylists and ignores cancelled bookings", async () => {
    const first = await makeStylistAndService("FreeA");
    const second = await makeStylistAndService("FreeB");
    await createBooking(first.staff.id, first.service.id, "2099-05-07T10:00:00.000Z", "CANCELLED");
    await createBooking(first.staff.id, first.service.id, "2099-05-07T10:00:00.000Z", "CONFIRMED");
    await expect(createBooking(second.staff.id, second.service.id, "2099-05-07T10:00:00.000Z")).resolves.toMatchObject({ status: "CONFIRMED" });
  });

  it("round-trips a fixed decimal price exactly", async () => {
    const { staff, service } = await makeStylistAndService("Decimal");
    const booking = await createBooking(staff.id, service.id, "2099-05-08T10:00:00.000Z");
    const saved = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id }, select: { quotedPrice: true } });
    expect(saved.quotedPrice.toFixed(2)).toBe("1500.50");
  });

  it("blocks hard deletion of services and stylists with bookings", async () => {
    const { staff, service } = await makeStylistAndService("Retain");
    await createBooking(staff.id, service.id, "2099-05-09T10:00:00.000Z");
    await expect(prisma.service.delete({ where: { id: service.id } })).rejects.toBeTruthy();
    await expect(prisma.staff.delete({ where: { id: staff.id } })).rejects.toBeTruthy();
    await expect(prisma.service.update({ where: { id: service.id }, data: { active: false } })).resolves.toMatchObject({ active: false });
    await expect(prisma.staff.update({ where: { id: staff.id }, data: { active: false } })).resolves.toMatchObject({ active: false });
  });

  it("keeps seeded rows unique after the seed has run twice", async () => {
    const seedEmails = ["admin@bookwise.local", "amina@bookwise.local", "sara@bookwise.local", "hira@bookwise.local", "customer1@bookwise.local", "customer2@bookwise.local", "customer3@bookwise.local"];
    const seededUsers = await prisma.user.count({ where: { email: { in: seedEmails } } });
    const seededServices = await prisma.service.count({ where: { name: { in: ["Haircut & Styling", "Hair Coloring", "Hair Spa", "Facial Treatment", "Skin Consultation", "Manicure", "Nail Art", "Bridal Makeup"] } } });
    expect(seededUsers).toBe(7);
    expect(seededServices).toBe(8);
  });
});
