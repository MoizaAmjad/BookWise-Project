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
});

test("a customer can sign in and cannot enter the admin area", async ({ page }) => {
  test.skip(!process.env.DATABASE_URL_TEST, "Requires the isolated test database configured by CI.");
  const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL_TEST } } });
  const email = `m2-e2e-${randomUUID()}@test.bookwise.local`;
  const password = "M2-browser-test-password-42";
  let userId: string | undefined;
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
    userId = user.id;

    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByRole("heading", { name: /Hello, M2 Browser Customer/i })).toBeVisible();

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/forbidden$/);
  } finally {
    if (userId) await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  }
});
