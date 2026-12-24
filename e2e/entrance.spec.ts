import { expect, test, type Page } from "@playwright/test";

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

/** Opens the homepage as it is before any script has loaded: only what is in the page itself runs. */
async function openWithoutScripts(page: Page) {
  await page.route("**/_next/static/chunks/**", (route) => route.abort());
  await page.goto("/", { waitUntil: "commit" });
}

/** When each of the first cards starts its entrance, in ms; null for one that hasn't got one. */
const cardDelays = (page: Page, count: number) =>
  page.locator(".home__cards > li").evaluateAll(
    (cards, count) =>
      cards.slice(0, count).map((card) => card.getAnimations().find((animation) => animation.id === "reveal")?.effect?.getTiming().delay ?? null),
    count,
  );

test("the cards come in with the first paint, in reading order, before any script has loaded", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openWithoutScripts(page);
  await expect.poll(() => cardDelays(page, 4)).toEqual([60, 120, 170, 210]);
});

test("on a phone, one card at a time, the first doesn't wait", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openWithoutScripts(page);
  await expect.poll(() => cardDelays(page, 1)).toEqual([0]);
});

/** Notes the left column's opacity on every frame it is there, from now on. */
const watchAside = (page: Page) =>
  page.evaluate(() => {
    const samples: number[] = [];
    Object.assign(window, { asideSamples: samples });
    const look = () => {
      const aside = document.querySelector(".home__aside");
      if (aside) samples.push(Number(getComputedStyle(aside).opacity));
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });

const asideSamples = (page: Page) => page.evaluate(() => (window as unknown as { asideSamples: number[] }).asideSamples);

test("going back shows the page at once; a link to it still plays the entrance", async ({ page }) => {
  const aside = page.locator(".home__aside");
  const toAbout = async () => {
    await page.locator(".home__more").click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.getByRole("heading", { level: 1, name: "About me" })).toBeVisible();
  };

  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-reveal-ready", "");
  await toAbout();
  await watchAside(page);
  await page.goBack();
  await expect(aside).toBeVisible();
  await page.waitForTimeout(300);
  const back = await asideSamples(page);
  expect(back.length).toBeGreaterThan(0);
  expect(back.filter((opacity) => opacity !== 1)).toEqual([]);
  await expect(page.locator("html")).not.toHaveAttribute("data-reveal-still");

  await toAbout();
  await watchAside(page);
  await page.locator(".crumb__home").click();
  await expect(aside).toBeVisible();
  await page.waitForTimeout(300);
  expect(Math.min(...(await asideSamples(page)))).toBeLessThan(1);
});
