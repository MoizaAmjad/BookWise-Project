import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/database/client";
import { getAvailableSlots } from "@/lib/slots/service";

export type CreateBookingInput = { serviceId: string; staffId: string; startAt: Date; name: string; email: string; phone?: string; note?: string };

function isOverlapConflict(error: unknown) {
  const text = error instanceof Prisma.PrismaClientKnownRequestError ? `${error.message} ${JSON.stringify(error.meta ?? {})}` : String(error);
  return text.includes("bookings_active_staff_no_overlap") || text.includes("23P01");
}

function localDateAt(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export async function createCustomerBooking(customerId: string, input: CreateBookingInput) {
  const settings = await prisma.salonSettings.findUnique({ where: { id: "default" } });
  const customer = await prisma.user.findUnique({ where: { id: customerId }, select: { id: true, role: true, name: true, email: true, phone: true, emailVerifiedAt: true } });
  if (!settings || !customer) return { kind: "unavailable" as const };
  if (customer.role !== "CUSTOMER") return { kind: "wrong-role" as const };
  if (!customer.emailVerifiedAt) return { kind: "unverified" as const };
  if (input.email.trim().toLowerCase() !== customer.email.toLowerCase()) return { kind: "invalid-email" as const };

  const date = localDateAt(input.startAt, settings.timezone);
  const slots = await getAvailableSlots(input.serviceId, input.staffId, date);
  const candidate = slots.find((slot) => slot.startAt.getTime() === input.startAt.getTime());
  if (!candidate) return { kind: "unavailable-slot" as const };
  const service = await prisma.service.findFirst({ where: { id: input.serviceId, active: true }, select: { id: true, name: true, durationMinutes: true, price: true, priceIsEstimate: true } });
  if (!service) return { kind: "unavailable-slot" as const };

  const status = settings.requireApproval ? "PENDING" : "CONFIRMED";
  const staffCandidates = input.staffId === "ANY" ? candidate.staffIds : candidate.staffIds.filter((id) => id === input.staffId);
  if (!staffCandidates.length) return { kind: "unavailable-slot" as const };
  for (const staffId of staffCandidates) {
    const referenceNumber = `BW-${randomBytes(5).toString("hex").toUpperCase()}`;
    try {
      const booking = await prisma.$transaction(async (tx) => {
        const created = await tx.booking.create({
          data: {
            referenceNumber,
            customerId: customer.id,
            customerName: input.name.trim() || customer.name,
            customerPhone: input.phone?.trim() || customer.phone,
            staffId,
            serviceId: service.id,
            startAt: candidate.startAt,
            endAt: candidate.endAt,
            status,
            paymentStatus: "DUE_AT_SALON",
            quotedPrice: service.price,
            note: input.note?.trim() || null,
          },
          include: { service: true, staff: { include: { user: { select: { name: true } } } } },
        });
        await tx.auditLog.create({
          data: {
            actorId: customer.id,
            bookingId: created.id,
            action: "BOOKING_CREATED",
            details: { referenceNumber, serviceId: service.id, staffId, startAt: candidate.startAt.toISOString(), endAt: candidate.endAt.toISOString(), status },
          },
        });
        return created;
      });
      return { kind: "created" as const, booking, settings };
    } catch (error) {
      if (isOverlapConflict(error)) continue;
      throw error;
    }
  }
  return { kind: "unavailable-slot" as const };
}
