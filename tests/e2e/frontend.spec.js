import { test, expect } from "@playwright/test";

test("login page has required-field validation", async ({ page }) => {
  await page.goto("/#/login");
  await page.getByRole("button", { name: "Sign in to workspace" }).click();
  await expect(page.getByRole("textbox", { name: "Email address" })).toBeFocused();
});

test("frontend loads without critical console errors", async ({ page }) => {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/#/login");
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Sign in" })).toBeVisible();
  expect(errors).toEqual([]);
});
