import { expect, test } from "@playwright/test";

test("summons, uses, remembers, and refines an app", async ({ page, request }) => {
  await request.delete("/api/apps");
  await page.goto("/");

  await page.locator("textarea").fill("Make an app where plants complain about their owners");
  await page.getByRole("button", { name: "Summon app" }).click();
  await expect(page.getByText("Two quick product decisions")).toBeVisible();

  await page.locator(".interview-card textarea").fill("Automatically. Make it funny but genuinely useful, with no signup.");
  await page.getByRole("button", { name: "Build it now" }).click();

  await expect(page.getByText("Ready now")).toBeVisible();
  await expect(page.locator("h1")).toHaveText("Plant Hotline");
  await expect(page.locator(".dna-card")).toContainText("Avoid forced signup");
  await expect(page.locator(".app-stat strong")).toHaveText("2");

  await page.locator(".app-tabs button").filter({ hasText: "Create" }).click();
  const inputs = page.locator(".app-form input");
  await inputs.nth(0).fill("Aloe has entered negotiations");
  await inputs.nth(1).fill("Water requested immediately");
  await inputs.nth(2).fill("9");
  await page.locator(".app-form .app-primary").click();
  await page.locator(".app-tabs button").filter({ hasText: "Now" }).click();
  await expect(page.locator(".app-stat strong")).toHaveText("3");

  await page.locator(".refine-box input").fill("Make the experience dark and dramatically playful");
  await page.getByRole("button", { name: "Transform" }).click();
  await expect(page.locator(".summon-message small")).toContainText("version 2");
});
