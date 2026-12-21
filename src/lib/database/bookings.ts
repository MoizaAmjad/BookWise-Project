import { prisma } from "@/lib/database/client";

export function findBookingByReference(referenceNumber: string) {
  return prisma.booking.findUnique({
    where: { referenceNumber },
    include: {
      service: { select: { name: true, category: true, durationMinutes: true } },
      staff: { include: { user: { select: { name: true } } } },
      customer: { select: { id: true, name: true, email: true } },
    },
  });
}
