import { prisma } from "@/lib/database/client";

export function findActiveStylists() {
  return prisma.staff.findMany({
    where: { active: true, user: { role: "STYLIST" } },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      services: { where: { service: { active: true } }, select: { serviceId: true } },
    },
    orderBy: { user: { name: "asc" } },
  });
}

export function deactivateStylist(id: string) {
  return prisma.staff.update({ where: { id }, data: { active: false } });
}
