import { describe, expect, it } from "vitest";
import { bookingDetailsSchema, bookingRequestSchema } from "@/lib/bookings/validation";

describe("customer booking request validation", () => {
  const valid = { serviceId: "00000000-0000-4000-8000-000000000001", staffId: "ANY", startAt: "2027-01-04T10:00:00.000Z", name: "BookWise Guest", email: "guest@example.test" };

  it("accepts only the client-selected service, stylist, time and contact details", () => {
    expect(bookingRequestSchema.safeParse(valid).success).toBe(true);
  });

  it.each([{ price: 1 }, { durationMinutes: 1 }, { endAt: "2027-01-04T10:01:00.000Z" }])("rejects tampered server-owned booking values %o", (extra) => {
    expect(bookingRequestSchema.safeParse({ ...valid, ...extra }).success).toBe(false);
  });

  it("validates user contact details on the client and server", () => {
    expect(bookingDetailsSchema.safeParse({ name: "A", email: "bad" }).success).toBe(false);
    expect(bookingDetailsSchema.safeParse({ name: "Amina Noor", email: "amina@example.test", phone: "", note: "Short note" }).success).toBe(true);
  });
});
