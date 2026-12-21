import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/security/passwords";

const databaseUrl = process.env.DATABASE_URL_TEST;
if (databaseUrl) {
  const databaseName = new URL(databaseUrl).pathname.replace(/^\//, "").toLowerCase();
  if (!databaseName.includes("test")) throw new Error("DATABASE_URL_TEST must point to a database whose name contains 'test'.");
  process.env.DATABASE_URL = databaseUrl;
}

const { prisma } = await import("@/lib/database/client");
const { createCustomerBooking } = await import("@/lib/bookings/create");
const integration = describe.skipIf(!databaseUrl);
const testId = randomUUID().slice(0, 8);
const createdUserIds: string[] = [];
let serviceId: string | undefined;
let staffId: string | undefined;
let customerId: string | undefined;
let unverifiedCustomerId: string | undefined;

integration("M5 atomic booking gate", () => {
  beforeAll(async () => {
    const customer = await prisma.user.create({ data: { name: "M5 Customer", email: `m5-customer-${testId}@test.bookwise.local`, passwordHash: await hashPassword("m5-customer-password"), role: "CUSTOMER", emailVerifiedAt: new Date() } });
    customerId = customer.id;
    createdUserIds.push(customer.id);
    const unverifiedCustomer = await prisma.user.create({ data: { name: "M5 Unverified Customer", email: `m5-unverified-${testId}@test.bookwise.local`, passwordHash: await hashPassword("m5-unverified-password"), role: "CUSTOMER" } });
    unverifiedCustomerId = unverifiedCustomer.id;
    createdUserIds.push(unverifiedCustomer.id);
    const stylistUser = await prisma.user.create({ data: { name: "M5 Stylist", email: `m5-stylist-${testId}@test.bookwise.local`, passwordHash: await hashPassword("m5-stylist-password"), role: "STYLIST", emailVerifiedAt: new Date() } });
    createdUserIds.push(stylistUser.id);
    const staff = await prisma.staff.create({ data: { userId: stylistUser.id, bio: "M5 integration stylist", specialties: ["Hair"] } });
    staffId = staff.id;
    const service = await prisma.service.create({ data: { name: `M5 Service ${testId}`, category: "HAIR", description: "M5 test service", durationMinutes: 30, price: "1500.50", includes: ["Consultation"] } });
    serviceId = service.id;
    await prisma.staffService.create({ data: { staffId: staff.id, serviceId: service.id } });
    await prisma.availability.create({ data: { staffId: staff.id, weekday: 1, startTime: new Date(Date.UTC(1970, 0, 1, 9)), endTime: new Date(Date.UTC(1970, 0, 1, 17)) } });
  });

  afterAll(async () => {
    if (customerId) await prisma.auditLog.deleteMany({ where: { actorId: customerId } });
    if (customerId) await prisma.booking.deleteMany({ where: { customerId } });
    if (serviceId && staffId) await prisma.staffService.deleteMany({ where: { serviceId, staffId } });
    if (staffId) {
      await prisma.availability.deleteMany({ where: { staffId } });
      await prisma.timeOff.deleteMany({ where: { staffId } });
      await prisma.staff.delete({ where: { id: staffId } });
    }
    if (serviceId) await prisma.service.delete({ where: { id: serviceId } });
    for (const id of createdUserIds) await prisma.user.delete({ where: { id } });
  });

  it("uses database price, timezone end time, status and atomic audit writes", async () => {
    const result = await createCustomerBooking(customerId!, { serviceId: serviceId!, staffId: staffId!, startAt: new Date("2027-01-04T10:00:00.000Z"), name: "M5 Customer", email: `m5-customer-${testId}@test.bookwise.local`, note: "private-note-m5" });
    expect(result.kind).toBe("created");
    if (result.kind !== "created") return;
    expect(result.booking.quotedPrice.toString()).toBe("1500.5");
    expect(result.booking.endAt.toISOString()).toBe("2027-01-04T10:30:00.000Z");
    expect(result.booking.status).toBe("CONFIRMED");
    expect(result.booking.paymentStatus).toBe("DUE_AT_SALON");
    const audit = await prisma.auditLog.findFirstOrThrow({ where: { bookingId: result.booking.id } });
    expect(audit.action).toBe("BOOKING_CREATED");
    expect(JSON.stringify(audit.details)).not.toContain("private-note-m5");
  });

  it("refuses to create a booking for an unverified customer", async () => {
    const result = await createCustomerBooking(unverifiedCustomerId!, { serviceId: serviceId!, staffId: staffId!, startAt: new Date("2027-01-04T12:00:00.000Z"), name: "M5 Unverified Customer", email: `m5-unverified-${testId}@test.bookwise.local` });
    expect(result.kind).toBe("unverified");
  });

  it.each([{ count: 2, date: "2027-01-11" }, { count: 10, date: "2027-01-18" }])("allows exactly one of $count simultaneous requests for a shared slot", async ({ count, date }) => {
    const input = { serviceId: serviceId!, staffId: staffId!, startAt: new Date(`${date}T10:00:00.000Z`), name: "M5 Customer", email: `m5-customer-${testId}@test.bookwise.local` };
    const results = await Promise.all(Array.from({ length: count }, () => createCustomerBooking(customerId!, input)));
    expect(results.filter((result) => result.kind === "created")).toHaveLength(1);
    expect(results.filter((result) => result.kind === "unavailable-slot")).toHaveLength(count - 1);
  });
});
