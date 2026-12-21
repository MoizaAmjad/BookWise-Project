import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { hashPassword } from "../../src/lib/security/passwords";

test("authentication pages render and protected pages return guests to sign in", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Good to see you." })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();

  await page.goto("/register");
  await expect(page.getByRole("heading", { name: "Create your account." })).toBeVisible();
  await expect(page.getByLabel("Name")).toBeVisible();

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fadmin$/);
  const bookingResponse = await page.request.post("/api/bookings", { data: {} });
  expect(bookingResponse.status()).toBe(401);
});

test("a customer can sign in and cannot enter the admin area", async ({ page }) => {
  test.setTimeout(90_000);
  test.skip(!process.env.DATABASE_URL_TEST, "Requires the isolated test database configured by CI.");
  const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL_TEST } } });
  const email = `m2-e2e-${randomUUID()}@test.bookwise.local`;
  const stylistEmail = `m2-e2e-stylist-${randomUUID()}@test.bookwise.local`;
  const password = "M2-browser-test-password-42";
  const userIds: string[] = [];
  try {
    const user = await prisma.user.create({
      data: {
        name: "M2 Browser Customer",
        email,
        passwordHash: await hashPassword(password),
        role: "CUSTOMER",
        emailVerifiedAt: new Date(),
      },
      select: { id: true },
    });
    userIds.push(user.id);

    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByRole("heading", { name: /Hello, M2 Browser Customer/i })).toBeVisible();

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/forbidden$/);

    await page.goto("/stylist");
    await expect(page).toHaveURL(/\/forbidden$/);

    const stylist = await prisma.user.create({
      data: {
        name: "M2 Browser Stylist",
        email: stylistEmail,
        passwordHash: await hashPassword(password),
        role: "STYLIST",
        emailVerifiedAt: new Date(),
      },
      select: { id: true },
    });
    userIds.push(stylist.id);
    await page.goto("/login");
    await page.getByLabel("Email").fill(stylistEmail);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/stylist$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/forbidden$/);
  } finally {
    for (const userId of userIds) await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  }
});

test("public services and stylist pages show active database content and keep the service selected", async ({ page }) => {
  test.skip(!process.env.DATABASE_URL_TEST, "Requires the seeded test database configured by CI.");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Hair care" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Haircut & Styling" })).toBeVisible();
  await page.goto("/services");
  await expect(page.getByRole("heading", { name: "Services made for you." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Haircut & Styling" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Hair", exact: true })).toHaveAttribute("href", "/services?category=hair");
  await page.getByRole("link", { name: "Hair", exact: true }).click();
  await expect(page).toHaveURL(/category=hair$/);
  await expect(page.getByRole("heading", { name: "Haircut & Styling" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole("link", { name: "Haircut & Styling", exact: true }).click();
  await expect(page).toHaveURL(/\/services\/[a-f0-9-]+$/);
  await expect(page.getByRole("heading", { name: "Available stylists" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Amina Noor" })).toBeVisible();

  await page.goto("/stylists");
  await expect(page.getByRole("heading", { name: "Good hands, good company." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Amina Noor" })).toBeVisible();
  await page.goto("/services");
  await page.getByRole("link", { name: "Book Haircut & Styling" }).click();
  await expect(page).toHaveURL(/\/book\?service=[a-f0-9-]+$/);
  await expect(page.getByRole("heading", { name: "Haircut & Styling" })).toBeVisible();
});

test("public information routes have one page heading and responsive content", async ({ page }) => {
  for (const [path, heading] of [["/about", "Make room for yourself."], ["/gallery", "A little inspiration."], ["/contact", "Let’s plan your visit."], ["/policies", "Our policies."], ["/faq", "Frequently asked questions."]] as const) {
    await page.goto(path);
    for (const width of [320, 375, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  }
});
