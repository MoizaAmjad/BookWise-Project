import type { ServiceCategory } from "@prisma/client";
import { prisma } from "@/lib/database/client";

export const serviceCategories: { value: ServiceCategory; label: string }[] = [
  { value: "HAIR", label: "Hair" },
  { value: "SKIN", label: "Skin" },
  { value: "NAILS", label: "Nails" },
  { value: "MAKEUP", label: "Makeup" },
];

export function categoryLabel(category: string) {
  return serviceCategories.find((item) => item.value === category)?.label ?? category;
}

export function formatPrice(price: { toString(): string }, currency: string) {
  const [whole = "0", fraction = "00"] = price.toString().split(".");
  const formattedWhole = new Intl.NumberFormat("en-PK").format(BigInt(whole));
  return `${currency} ${formattedWhole}.${fraction.padEnd(2, "0").slice(0, 2)}`;
}

export async function getPublicServices(category?: ServiceCategory) {
  return prisma.service.findMany({
    where: { active: true, ...(category ? { category } : {}) },
    orderBy: [{ category: "asc" }, { name: "asc" }],
    include: { staff: { where: { staff: { active: true } }, select: { staffId: true } } },
  });
}

export async function getPublicService(id: string) {
  return prisma.service.findFirst({
    where: { id, active: true },
    include: {
      staff: {
        where: { staff: { active: true } },
        include: { staff: { include: { user: { select: { id: true, name: true } } } } },
      },
    },
  });
}

export async function getPublicStylists() {
  return prisma.staff.findMany({
    where: { active: true, user: { role: "STYLIST" } },
    include: {
      user: { select: { id: true, name: true } },
      services: { where: { service: { active: true } }, include: { service: { select: { id: true, name: true, category: true } } } },
      availability: { orderBy: { weekday: "asc" } },
    },
    orderBy: { user: { name: "asc" } },
  });
}

export async function getPublicStylist(id: string) {
  return prisma.staff.findFirst({
    where: { id, active: true, user: { role: "STYLIST" } },
    include: {
      user: { select: { id: true, name: true } },
      services: { where: { service: { active: true } }, include: { service: { select: { id: true, name: true, category: true, durationMinutes: true, price: true, priceIsEstimate: true } } } },
      availability: { orderBy: { weekday: "asc" } },
    },
  });
}

export async function getSalonSettings() {
  return prisma.salonSettings.findUnique({ where: { id: "default" } });
}

export function weekdayLabel(weekday: number) {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][weekday] ?? "";
}

export function timeLabel(value: Date) {
  return new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(value);
}
