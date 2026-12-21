import { prisma } from "@/lib/database/client";
import { calculateAvailableSlots, localMonthDates, localMidnightToUtc, type SlotContext } from "@/lib/slots/engine";

function nextLocalDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-${String(next.getUTCDate()).padStart(2, "0")}`;
}

function nextLocalMonth(month: string) {
  const [year, value] = month.split("-").map(Number);
  const next = new Date(Date.UTC(year, value, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

async function loadContext(serviceId: string, startDate: string, endDate: string): Promise<SlotContext | null> {
  const [service, settings] = await Promise.all([
    prisma.service.findFirst({
      where: { id: serviceId, active: true },
      include: { staff: { where: { staff: { active: true } }, include: { staff: { include: { availability: true } } } } },
    }),
    prisma.salonSettings.findUnique({ where: { id: "default" } }),
  ]);
  if (!service || !settings) return null;
  const from = localMidnightToUtc(startDate, settings.timezone);
  const to = localMidnightToUtc(endDate, settings.timezone);
  if (!from || !to || to <= from) throw new RangeError("The salon timezone or requested date is invalid.");
  const staffIds = service.staff.map(({ staff }) => staff.id);
  const [bookings, timeOff, closures] = staffIds.length ? await Promise.all([
    prisma.booking.findMany({ where: { staffId: { in: staffIds }, status: { in: ["PENDING", "CONFIRMED"] }, startAt: { lt: to }, endAt: { gt: from } }, select: { staffId: true, startAt: true, endAt: true, status: true } }),
    prisma.timeOff.findMany({ where: { staffId: { in: staffIds }, status: "APPROVED", startAt: { lt: to }, endAt: { gt: from } }, select: { staffId: true, startAt: true, endAt: true } }),
    prisma.salonClosure.findMany({ where: { startAt: { lt: to }, endAt: { gt: from } }, select: { startAt: true, endAt: true } }),
  ]) : [[], [], []];

  return {
    serviceId: service.id,
    serviceActive: service.active,
    durationMinutes: service.durationMinutes,
    eligibleStaff: service.staff.map(({ staff }) => ({ id: staff.id, active: staff.active, shifts: staff.availability })),
    rules: {
      timezone: settings.timezone,
      openingHours: settings.openingHours,
      slotIntervalMinutes: settings.slotIntervalMinutes,
      bufferMinutes: settings.bufferMinutes,
      bookingLeadMinutes: settings.bookingLeadMinutes,
    },
    bookings,
    timeOff,
    closures,
  };
}

export async function getAvailableSlots(serviceId: string, staffChoice: string, date: string, now = new Date()) {
  const context = await loadContext(serviceId, date, nextLocalDate(date));
  return context ? calculateAvailableSlots(context, staffChoice, date, now) : [];
}

export async function getAvailableDays(serviceId: string, staffChoice: string, month: string, now = new Date()) {
  const dates = localMonthDates(month);
  if (!dates.length) return [];
  const context = await loadContext(serviceId, dates[0], nextLocalMonth(month));
  if (!context) return [];
  return dates.filter((date) => calculateAvailableSlots(context, staffChoice, date, now).length > 0);
}
