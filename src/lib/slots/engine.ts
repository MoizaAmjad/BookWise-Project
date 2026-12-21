export type SlotBooking = { staffId: string; startAt: Date; endAt: Date; status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW" };
export type SlotBlock = { staffId: string; startAt: Date; endAt: Date };
export type SlotShift = { weekday: number; startTime: Date; endTime: Date };
export type SlotStaff = { id: string; active: boolean; shifts: SlotShift[] };
export type SlotRules = { timezone: string; openingHours: unknown; slotIntervalMinutes: number; bufferMinutes: number; bookingLeadMinutes: number };
export type SlotContext = { serviceId: string; serviceActive: boolean; durationMinutes: number; eligibleStaff: SlotStaff[]; rules: SlotRules; bookings: SlotBooking[]; timeOff: SlotBlock[]; closures: Omit<SlotBlock, "staffId">[] };
export type AvailableSlot = { startAt: Date; endAt: Date; staffIds: string[] };

const dayKeys = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export function isLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function localParts(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

export function localDateTimeToUtc(date: string, time: string, timezone: string): Date | null {
  if (!isLocalDate(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const target = Date.UTC(year, month - 1, day, hour, minute);
  let candidate = target;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = localParts(new Date(candidate), timezone);
    const represented = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute));
    const delta = target - represented;
    if (delta === 0) return new Date(candidate);
    candidate += delta;
  }
  return null;
}

function minutesOfDay(value: Date) {
  return value.getUTCHours() * 60 + value.getUTCMinutes();
}

function parseOpeningHours(openingHours: unknown, weekday: number): [string, string] | null {
  if (!openingHours || typeof openingHours !== "object") return null;
  const value = (openingHours as Record<string, unknown>)[dayKeys[weekday]];
  if (!Array.isArray(value) || value.length !== 2 || typeof value[0] !== "string" || typeof value[1] !== "string") return null;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value[0]) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value[1])) return null;
  return [value[0], value[1]];
}

function overlaps(start: number, end: number, blockStart: number, blockEnd: number) {
  return start < blockEnd && end > blockStart;
}

export function calculateAvailableSlots(context: SlotContext, staffChoice: string, date: string, now = new Date()): AvailableSlot[] {
  if (!context.serviceActive || !isLocalDate(date) || context.durationMinutes < 1 || context.rules.slotIntervalMinutes < 1 || context.rules.bufferMinutes < 0) return [];
  const [year, month, day] = date.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const opening = parseOpeningHours(context.rules.openingHours, weekday);
  if (!opening) return [];
  const openingStart = Number(opening[0].slice(0, 2)) * 60 + Number(opening[0].slice(3));
  const openingEnd = Number(opening[1].slice(0, 2)) * 60 + Number(opening[1].slice(3));
  if (openingEnd <= openingStart) return [];
  const minimumStart = now.getTime() + context.rules.bookingLeadMinutes * 60_000;
  const interval = context.rules.slotIntervalMinutes;
  const bufferMs = context.rules.bufferMinutes * 60_000;
  const eligible = context.eligibleStaff.filter((staff) => staff.active && (staffChoice === "ANY" || staff.id === staffChoice));
  const grouped = new Map<number, AvailableSlot>();

  for (const staff of eligible) {
    const shift = staff.shifts.find((item) => item.weekday === weekday);
    if (!shift) continue;
    const startMinute = Math.max(openingStart, minutesOfDay(shift.startTime));
    const endMinute = Math.min(openingEnd, minutesOfDay(shift.endTime));
    const firstSlot = Math.ceil(startMinute / interval) * interval;
    for (let slotMinute = firstSlot; slotMinute + context.durationMinutes + context.rules.bufferMinutes <= endMinute; slotMinute += interval) {
      const time = `${String(Math.floor(slotMinute / 60)).padStart(2, "0")}:${String(slotMinute % 60).padStart(2, "0")}`;
      const startAt = localDateTimeToUtc(date, time, context.rules.timezone);
      if (!startAt || startAt.getTime() < minimumStart) continue;
      const endAt = new Date(startAt.getTime() + context.durationMinutes * 60_000);
      const protectedEnd = endAt.getTime() + bufferMs;
      const bookingConflict = context.bookings.some((booking) => booking.staffId === staff.id && (booking.status === "PENDING" || booking.status === "CONFIRMED") && overlaps(startAt.getTime(), protectedEnd, booking.startAt.getTime(), booking.endAt.getTime() + bufferMs));
      if (bookingConflict) continue;
      const timeOffConflict = context.timeOff.some((block) => block.staffId === staff.id && overlaps(startAt.getTime(), protectedEnd, block.startAt.getTime(), block.endAt.getTime()));
      if (timeOffConflict) continue;
      const closureConflict = context.closures.some((block) => overlaps(startAt.getTime(), protectedEnd, block.startAt.getTime(), block.endAt.getTime()));
      if (closureConflict) continue;
      const key = startAt.getTime();
      const slot = grouped.get(key) ?? { startAt, endAt, staffIds: [] };
      slot.staffIds.push(staff.id);
      grouped.set(key, slot);
    }
  }

  return [...grouped.values()].sort((a, b) => a.startAt.getTime() - b.startAt.getTime()).map((slot) => ({ ...slot, staffIds: slot.staffIds.sort() }));
}

export function localMonthDates(month: string): string[] {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return [];
  const [year, value] = month.split("-").map(Number);
  const count = new Date(Date.UTC(year, value, 0)).getUTCDate();
  return Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`);
}

export function localMidnightToUtc(date: string, timezone: string) {
  return localDateTimeToUtc(date, "00:00", timezone);
}
