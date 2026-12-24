import { expect, test } from "@playwright/test";

test("blocks below the fold wait for the scroll, then come in", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto("/");
  const title = page.getByRole("heading", { level: 2, name: "Approach" });
  await expect(page.locator("html")).toHaveAttribute("data-reveal-ready", "");
  await expect(title).not.toHaveAttribute("data-in", "");
  await title.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(title).toHaveAttribute("data-in", "");
});

test("with reduced motion, nothing waits hidden", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const title = page.getByRole("heading", { level: 2, name: "Approach" });
  expect(await title.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
});
