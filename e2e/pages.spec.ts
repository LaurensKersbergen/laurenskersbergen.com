import { expect, test } from "@playwright/test";
import { expectAccessible } from "./helpers";
import { socials } from "../lib/site";

// Every page but the projects (projects.spec.ts): it loads and passes axe in both schemes.
const pages = ["/", "/about", "/health", "/tweets", "/listening", "/privacy"];

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    for (const path of pages) {
      test(`${path} renders and passes an accessibility check`, async ({ page }) => {
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);

        await expectAccessible(page);
      });
    }
  });
}

// Every page but the homepage opens with a breadcrumb: the portrait and name link home, then the trail.
for (const [path, trail] of [
  ["/about", "About"],
  ["/projects", "Projects"],
  ["/projects/hori", "Hori"],
  ["/health", "Health"],
  ["/tweets", "Tweets"],
  ["/listening", "Listening"],
] as const) {
  test(`${path} has a breadcrumb that leads home`, async ({ page }) => {
    await page.goto(path);
    const crumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumb.locator('[aria-current="page"]')).toHaveText(trail);
    await crumb.getByRole("link", { name: "Laurens Kersbergen" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(".home")).toBeVisible();
  });
}

test("the foot of a page links to X, LinkedIn, GitHub and email", async ({ page }) => {
  await page.goto("/about");
  const footer = page.getByRole("contentinfo");
  for (const social of socials) await expect(footer.getByRole("link", { name: social.label })).toHaveAttribute("href", social.href);
});

test("the foot of a page leads to About, except on About itself", async ({ page }) => {
  await page.goto("/about");
  const about = page.getByRole("contentinfo").getByRole("link", { name: "About", exact: true });
  await expect(about).toBeHidden();
  for (const path of ["/projects", "/projects/miro", "/health"]) {
    await page.goto(path);
    await expect(about).toBeVisible();
  }
  await about.click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1, name: "About me" })).toBeVisible();
});

test("the first Tab stop skips to the content", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard paths are checked on the desktop profile");
  await page.goto("/about");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});
