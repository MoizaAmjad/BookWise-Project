import { describe, expect, it } from "vitest";
import { calculateAvailableSlots, localDateTimeToUtc, type SlotContext } from "@/lib/slots/engine";

const date = "2026-12-21";
const monday = 1;
const time = (hour: number, minute = 0) => new Date(Date.UTC(1970, 0, 1, hour, minute));
const instant = (hour: number, minute = 0) => new Date(Date.UTC(2026, 11, 21, hour, minute));

function context(overrides: Partial<SlotContext> = {}): SlotContext {
  return {
    serviceId: "service-1",
    serviceActive: true,
    durationMinutes: 60,
    eligibleStaff: [{ id: "staff-a", active: true, shifts: [{ weekday: monday, startTime: time(9), endTime: time(17) }] }],
    rules: { timezone: "Asia/Karachi", openingHours: { monday: ["09:00", "17:00"] }, slotIntervalMinutes: 30, bufferMinutes: 0, bookingLeadMinutes: 0 },
    bookings: [],
    timeOff: [],
    closures: [],
    ...overrides,
  };
}

function localTimes(slots: ReturnType<typeof calculateAvailableSlots>) {
  return slots.map(({ startAt }) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(startAt));
}

describe("BookWise slot engine", () => {
  it("offers 9:00 first and 16:00 last for a 60-minute service in a 9–17 shift", () => {
    const slots = calculateAvailableSlots(context(), "staff-a", date, new Date("2026-12-20T00:00:00Z"));
    expect(localTimes(slots).at(0)).toBe("09:00");
    expect(localTimes(slots).at(-1)).toBe("16:00");
    expect(localTimes(slots)).not.toContain("16:30");
  });

  it("keeps service end time separate and reserves the configured buffer", () => {
    const schedule = context({
      durationMinutes: 45,
      rules: { ...context().rules, slotIntervalMinutes: 15, bufferMinutes: 15 },
      bookings: [{ staffId: "staff-a", startAt: instant(5), endAt: instant(5, 45), status: "CONFIRMED" }],
    });
    const slots = calculateAvailableSlots(schedule, "staff-a", date, new Date("2026-12-20T00:00:00Z"));
    const slotAtEleven = slots.find((slot) => localTimes([slot])[0] === "11:00");
    expect(slotAtEleven?.endAt.toISOString()).toBe("2026-12-21T06:45:00.000Z");
    expect(localTimes(slots)).not.toContain("10:45");
  });

  it("removes every slot overlapping a booking and preserves adjacent times", () => {
    const schedule = context({ bookings: [{ staffId: "staff-a", startAt: instant(7), endAt: instant(8), status: "CONFIRMED" }] });
    const slots = calculateAvailableSlots(schedule, "staff-a", date, new Date("2026-12-20T00:00:00Z"));
    expect(localTimes(slots)).toContain("11:00");
    expect(localTimes(slots)).not.toContain("11:30");
    expect(localTimes(slots)).not.toContain("12:00");
    expect(localTimes(slots)).toContain("13:00");
  });

  it("blocks pending and confirmed bookings but ignores cancelled and completed bookings", () => {
    const booking = { staffId: "staff-a", startAt: instant(7), endAt: instant(8), status: "CONFIRMED" as const };
    for (const status of ["PENDING", "CONFIRMED"] as const) {
      expect(localTimes(calculateAvailableSlots(context({ bookings: [{ ...booking, status }] }), "staff-a", date, new Date("2026-12-20T00:00:00Z")))).not.toContain("12:00");
    }
    for (const status of ["CANCELLED", "COMPLETED", "NO_SHOW"] as const) {
      expect(localTimes(calculateAvailableSlots(context({ bookings: [{ ...booking, status }] }), "staff-a", date, new Date("2026-12-20T00:00:00Z")))).toContain("12:00");
    }
  });

  it("removes approved time off and closures but ignores unapproved time off", () => {
    const lunch = { staffId: "staff-a", startAt: instant(7), endAt: instant(8) };
    const approved = context({ timeOff: [lunch] });
    const slots = calculateAvailableSlots(approved, "staff-a", date, new Date("2026-12-20T00:00:00Z"));
    expect(localTimes(slots)).not.toContain("11:30");
    expect(localTimes(slots)).not.toContain("12:00");
    expect(localTimes(slots)).toContain("13:00");
    const closed = context({ closures: [{ startAt: instant(4), endAt: instant(12) }] });
    expect(calculateAvailableSlots(closed, "staff-a", date, new Date("2026-12-20T00:00:00Z"))).toHaveLength(0);
  });

  it("returns no past or insufficient-lead-time slots", () => {
    const schedule = context({ rules: { ...context().rules, bookingLeadMinutes: 60 } });
    const slots = calculateAvailableSlots(schedule, "staff-a", date, new Date("2026-12-21T04:00:00Z"));
    expect(localTimes(slots)).not.toContain("09:00");
    expect(localTimes(slots)[0]).toBe("10:00");
    expect(calculateAvailableSlots(context(), "staff-a", "2026-12-20", new Date("2026-12-19T00:00:00Z"))).toEqual([]);
  });

  it("combines any available staff and excludes unavailable or unlinked staff", () => {
    const staffB = { id: "staff-b", active: true, shifts: [{ weekday: monday, startTime: time(9), endTime: time(17) }] };
    const busyA = { staffId: "staff-a", startAt: instant(4), endAt: instant(12), status: "CONFIRMED" as const };
    const schedule = context({ eligibleStaff: [...context().eligibleStaff, staffB], bookings: [busyA] });
    const any = calculateAvailableSlots(schedule, "ANY", date, new Date("2026-12-20T00:00:00Z"));
    expect(any[0].staffIds).toEqual(["staff-b"]);
    const allBusy = context({ eligibleStaff: [...context().eligibleStaff, staffB], bookings: [busyA, { ...busyA, staffId: "staff-b" }] });
    expect(calculateAvailableSlots(allBusy, "ANY", date, new Date("2026-12-20T00:00:00Z"))).toHaveLength(0);
    expect(calculateAvailableSlots(schedule, "staff-unlinked", date, new Date("2026-12-20T00:00:00Z"))).toHaveLength(0);
  });

  it("returns no slots on a weekday with no availability row", () => {
    expect(calculateAvailableSlots(context(), "staff-a", "2026-12-22", new Date("2026-12-20T00:00:00Z"))).toEqual([]);
  });

  it("converts Asia/Karachi 15:00 into 10:00 UTC", () => {
    expect(localDateTimeToUtc(date, "15:00", "Asia/Karachi")?.toISOString()).toBe("2026-12-21T10:00:00.000Z");
  });
});
