import { expect, test } from "@playwright/test";

test("summons, uses, remembers, and refines an app", async ({ page, request }) => {
  await request.delete("/api/apps");
  await page.goto("/");

  await page.locator("textarea").fill(
    "Our friend group of six keeps losing track of who chose dinner. Record who picked last and show whose turn it is next."
  );
  await page.getByRole("button", { name: "Summon it" }).click();

  // Detailed prompt may skip questions and auto-build; otherwise one clarification then build
  const clarify = page.locator(".discovery-card textarea");
  if (await clarify.isVisible({ timeout: 15_000 }).catch(() => false)) {
    await clarify.fill("Six people. Show current picker and a simple history of past picks.");
    await page.getByRole("button", { name: "Continue" }).click();
  }

  await expect(page.locator(".ready-eyebrow")).toHaveText("It exists", { timeout: 180_000 });
  await expect(page.locator(".ready-title")).not.toHaveText("Untitled idea", { timeout: 10_000 });

  const primary = page.locator(".app-form .app-primary, .app-primary").first();
  if (await primary.count()) {
    const inputs = page.locator(".app-form input");
    const count = await inputs.count();
    for (let i = 0; i < Math.min(count, 2); i += 1) {
      await inputs.nth(i).fill(i === 0 ? "Alex" : "Pizza night");
    }
    await primary.click();
  }

  await page.locator(".ready-transform input").fill("Add a note field for where we ate");
  await page.getByRole("button", { name: "Transform" }).click();
  await expect(page.locator(".ready-version")).toContainText("Version 2", { timeout: 180_000 });
});
