import { randomBytes, scryptSync } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function disabledSeedPasswordHash() {
  const salt = randomBytes(16);
  const digest = scryptSync(randomBytes(32), salt, 64, { N: 16_384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$v1$16384$${salt.toString("hex")}$${digest.toString("hex")}`;
}

const stylists = [
  { name: "Amina Noor", email: "amina@bookwise.local", bio: "Hair stylist focused on thoughtful cuts and color.", specialties: ["Hair", "Color"] },
  { name: "Sara Malik", email: "sara@bookwise.local", bio: "Skin specialist with a calm, personal approach.", specialties: ["Skin", "Facials"] },
  { name: "Hira Khan", email: "hira@bookwise.local", bio: "Nail artist and makeup stylist for special days.", specialties: ["Nails", "Makeup"] },
];

const services = [
  { name: "Haircut & Styling", category: "HAIR", description: "A tailored cut finished with a professional style.", durationMinutes: 45, price: "2500.00", priceIsEstimate: false, includes: ["Consultation", "Wash", "Style"], staff: ["amina@bookwise.local"] },
  { name: "Hair Coloring", category: "HAIR", description: "Personalized color service with a stylist consultation.", durationMinutes: 90, price: "4500.00", priceIsEstimate: true, includes: ["Consultation", "Color service", "Finish"], staff: ["amina@bookwise.local"] },
  { name: "Hair Spa", category: "HAIR", description: "A nourishing hair treatment and relaxing finish.", durationMinutes: 60, price: "3200.00", priceIsEstimate: false, includes: ["Treatment", "Scalp massage", "Finish"], staff: ["amina@bookwise.local"] },
  { name: "Facial Treatment", category: "SKIN", description: "A skin treatment selected for your needs.", durationMinutes: 60, price: "3000.00", priceIsEstimate: false, includes: ["Skin consultation", "Cleanse", "Treatment"], staff: ["sara@bookwise.local"] },
  { name: "Skin Consultation", category: "SKIN", description: "A one-to-one consultation about your skin routine.", durationMinutes: 30, price: "1500.00", priceIsEstimate: false, includes: ["Skin review", "Routine advice"], staff: ["sara@bookwise.local"] },
  { name: "Manicure", category: "NAILS", description: "Nail shaping and a neat, polished finish.", durationMinutes: 45, price: "1600.00", priceIsEstimate: false, includes: ["Shape", "Cuticle care", "Polish"], staff: ["hira@bookwise.local"] },
  { name: "Nail Art", category: "NAILS", description: "A custom nail design with a stylist consultation.", durationMinutes: 45, price: "1800.00", priceIsEstimate: true, includes: ["Consultation", "Custom design"], staff: ["hira@bookwise.local"] },
  { name: "Bridal Makeup", category: "MAKEUP", description: "A makeup consultation and occasion-ready look.", durationMinutes: 120, price: "9000.00", priceIsEstimate: true, includes: ["Consultation", "Makeup application"], staff: ["hira@bookwise.local"] },
];

async function upsertSeedUser({ name, email, role, phone }) {
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name,
      email,
      role,
      phone,
      emailVerifiedAt: new Date(),
      passwordHash: disabledSeedPasswordHash(),
    },
  });
}

async function main() {
  const admin = await upsertSeedUser({ name: "Salon Admin", email: "admin@bookwise.local", role: "ADMIN" });
  void admin;

  const staffByEmail = new Map();
  for (const stylist of stylists) {
    const user = await upsertSeedUser({ ...stylist, role: "STYLIST" });
    const staff = await prisma.staff.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id, bio: stylist.bio, specialties: stylist.specialties },
    });
    staffByEmail.set(stylist.email, staff);
  }

  for (let index = 1; index <= 3; index += 1) {
    await upsertSeedUser({
      name: `Sample Customer ${index}`,
      email: `customer${index}@bookwise.local`,
      role: "CUSTOMER",
      phone: `+92300000000${index}`,
    });
  }

  for (const item of services) {
    const service = await prisma.service.upsert({
      where: { name: item.name },
      update: {},
      create: {
        name: item.name,
        category: item.category,
        description: item.description,
        durationMinutes: item.durationMinutes,
        price: item.price,
        priceIsEstimate: item.priceIsEstimate,
        includes: item.includes,
      },
    });
    for (const email of item.staff) {
      const staff = staffByEmail.get(email);
      await prisma.staffService.upsert({
        where: { staffId_serviceId: { staffId: staff.id, serviceId: service.id } },
        update: {},
        create: { staffId: staff.id, serviceId: service.id },
      });
    }
  }

  const open = new Date(Date.UTC(1970, 0, 1, 9, 0));
  const close = new Date(Date.UTC(1970, 0, 1, 17, 0));
  for (const staff of staffByEmail.values()) {
    for (const weekday of [1, 2, 3, 4, 5, 6]) {
      await prisma.availability.upsert({
        where: { staffId_weekday: { staffId: staff.id, weekday } },
        update: {},
        create: { staffId: staff.id, weekday, startTime: open, endTime: close },
      });
    }
  }

  await prisma.salonSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      timezone: process.env.SALON_TIMEZONE || "Asia/Karachi",
      currency: process.env.CURRENCY || "PKR",
      openingHours: {
        monday: ["09:00", "17:00"],
        tuesday: ["09:00", "17:00"],
        wednesday: ["09:00", "17:00"],
        thursday: ["09:00", "17:00"],
        friday: ["09:00", "17:00"],
        saturday: ["09:00", "17:00"],
        sunday: null,
      },
    },
  });

  console.log("BookWise development seed is ready.");
}

main()
  .catch(() => {
    console.error("BookWise development seed failed.");
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
