import { prisma } from "@/lib/database/client";

export function findActiveServices() {
  return prisma.service.findMany({
    where: { active: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
    include: {
      staff: {
        where: { staff: { active: true } },
        select: { staffId: true },
      },
    },
  });
}

export function findActiveServiceById(id: string) {
  return prisma.service.findFirst({ where: { id, active: true } });
}

export function deactivateService(id: string) {
  return prisma.service.update({ where: { id }, data: { active: false } });
}
