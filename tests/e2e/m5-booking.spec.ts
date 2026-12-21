import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { hashPassword } from "../../src/lib/security/passwords";

test("a guest can sign in mid-flow, confirm an available appointment and add it to a calendar", async ({ page }) => {
  test.setTimeout(90_000);
  test.skip(!process.env.DATABASE_URL_TEST, "Requires the seeded test database configured by CI.");
  const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL_TEST } } });
  const suffix = randomUUID();
  const email = `m5-browser-${suffix}@test.bookwise.local`;
  const password = "M5-browser-test-password-42";
  let customerId: string | undefined;
  try {
    const service = await prisma.service.findUniqueOrThrow({ where: { name: "Haircut & Styling" }, select: { id: true } });
    const customer = await prisma.user.create({ data: { name: "M5 Browser Customer", email, passwordHash: await hashPassword(password), role: "CUSTOMER", emailVerifiedAt: new Date() }, select: { id: true } });
    customerId = customer.id;

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/book?service=${service.id}`);
    await expect(page.getByRole("list", { name: "Booking progress" })).toBeVisible();
    await page.getByRole("button", { name: "Choose a stylist" }).click();
    await page.getByRole("button", { name: "Choose a time" }).click();
    await page.getByLabel("Month").fill("2027-01");
    await expect(page.getByLabel("Available date")).toContainText("Friday, January 8");
    await page.getByLabel("Available date").selectOption("2027-01-08");
    const threePm = page.getByRole("button", { name: /3:00 PM/ });
    await expect(threePm).toBeVisible();
    await threePm.click();
    await page.getByRole("button", { name: "Continue to your details" }).click();
    await expect(page).toHaveURL(/\/login\?returnTo=/);

    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/book\?service=.*&staff=ANY&startAt=.*&step=details/);
    await expect(page.getByRole("heading", { name: "Your details" })).toBeVisible();
    await page.getByLabel("Name").fill("M5 Browser Customer");
    await page.getByLabel("Phone (optional)").fill("+923001112233");
    await page.getByLabel("Note (optional)").fill("Please keep the appointment details ready.");
    await page.getByRole("button", { name: "Review appointment" }).click();
    await expect(page.getByRole("heading", { name: "Review your appointment" })).toBeVisible();
    await expect(page.getByText("Pay at salon")).toBeVisible();
    await expect(page.getByText("Haircut & Styling").first()).toBeVisible();
    expect(await page.getByLabel(/card number|cvv|paypal/i).count()).toBe(0);
    await page.getByRole("button", { name: "Confirm booking" }).click();
    await expect(page).toHaveURL(/\/bookings\/BW-[A-F0-9]+$/);
    await expect(page.getByRole("heading", { name: "We’ll see you soon." })).toBeVisible();
    const calendar = await page.request.get(new URL(await page.getByRole("link", { name: "Add to Calendar" }).getAttribute("href") ?? "", page.url()).toString());
    expect(calendar.status()).toBe(200);
    expect(calendar.headers()["content-type"]).toContain("text/calendar");
    expect(await calendar.text()).toContain("DTSTART:20270108T100000Z");
  } finally {
    if (customerId) {
      await prisma.auditLog.deleteMany({ where: { actorId: customerId } });
      await prisma.booking.deleteMany({ where: { customerId } });
      await prisma.user.delete({ where: { id: customerId } });
    }
    await prisma.$disconnect();
  }
});
