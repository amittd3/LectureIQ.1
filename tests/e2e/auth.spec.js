import { test, expect } from "@playwright/test";

test("protected routes redirect to login", async ({ page }) => {
  await page.goto("/#/dashboard", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/#\/login$/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});

test("invalid login shows an API error", async ({ page }) => {
  await page.goto("/#/login");
  await page.getByRole("textbox", { name: "Email address" }).fill("missing@example.com");
  await page.locator('input[name="password"]').fill("WrongPassword123!");
  await page.getByRole("button", { name: "Sign in to workspace" }).click();
  await expect(page.getByRole("alert")).toContainText("Invalid email or password");
});

test("student registration, login, navigation, and logout", async ({ page }) => {
  const email = `e2e-student-${Date.now()}@example.com`;
  const rollNumber = `E2E-${Date.now()}`;
  const password = "StrongPassword123!";

  await page.goto("/#/login");
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByRole("textbox", { name: "Full name" }).fill("E2E Student");
  await page.getByLabel("Institution").selectOption("OIST");
  await page.getByRole("textbox", { name: "Department" }).fill("Computer Science");
  await page.getByLabel("Account role").selectOption("student");
  await page.getByRole("textbox", { name: "Roll Number" }).fill(rollNumber);
  await page.getByRole("textbox", { name: "Email address" }).fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('input[name="password_confirm"]').fill(password);
  await page.getByRole("button", { name: "Create student account" }).click();

  await expect(page).toHaveURL(/#\/dashboard$/);
  await expect(page.getByText(/Good (morning|afternoon|evening),/)).toBeVisible();

  for (const route of [
    "/lectures",
    "/attendance",
    "/analytics",
    "/reports",
  ]) {
    await page.goto(`/#${route}`);
    await expect(page.locator("main")).toBeVisible();
  }

  await page.goto("/#/dashboard");
  await page.getByRole("button", { name: "Open teacher profile menu" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/#\/login$/);
});
