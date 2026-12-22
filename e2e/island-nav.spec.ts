import { expect, test, type Page, type TestInfo } from "@playwright/test";

// The floating island menu: a disclosure in the top-right corner of the homepage (the other pages
// swap the header for a breadcrumb). Only a press on its
// toggle (the panel's first row) opens it; the toggle reads "menu" collapsed and "close" open.
const island = (page: Page) => page.getByRole("navigation", { name: "Site" });
const toggle = (page: Page) => island(page).getByRole("button");
const menuLink = (page: Page, name: string) => island(page).getByRole("link", { name, exact: true });
const currentLink = (page: Page) => island(page).locator('a[aria-current="page"]');
const focusInsideList = (page: Page) => page.evaluate(() => Boolean(document.activeElement?.closest("nav[aria-label='Site'] ul")));

// The island marks itself ready once hydrated; before that the toggle has no handlers.
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(island(page)).toHaveAttribute("data-ready", "");
}

async function press(page: Page, testInfo: TestInfo) {
  if (testInfo.project.name === "iphone") await toggle(page).tap();
  else await toggle(page).click();
}

async function expectOpen(page: Page) {
  await expect(toggle(page)).toHaveAttribute("aria-expanded", "true");
  await expect(toggle(page)).toHaveAccessibleName("close");
}

async function expectClosed(page: Page) {
  await expect(toggle(page)).toHaveAttribute("aria-expanded", "false");
  await expect(toggle(page)).toHaveAccessibleName("menu");
}

test("on the homepage the toggle reads Menu and home is marked as current", async ({ page }) => {
  await open(page, "/");
  await expectClosed(page);
  await expect(currentLink(page)).toHaveText("home");
});

// Every other page swaps the header for a breadcrumb: the portrait and name link home, then the trail.
const crumb = (page: Page) => page.getByRole("navigation", { name: "Breadcrumb" });

for (const [path, trail] of [
  ["/about", "About"],
  ["/projects", "Projects"],
  ["/projects/hori", "Hori"],
  ["/listening", "Listening"],
] as const) {
  test(`${path} shows a breadcrumb instead of the header`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("banner")).toBeHidden();
    await expect(crumb(page)).toBeVisible();
    await expect(crumb(page).getByRole("link", { name: "laurens kersbergen" })).toHaveAttribute("href", "/");
    await expect(crumb(page).locator('[aria-current="page"]')).toHaveText(trail);
  });
}

test("pressing the toggle opens it, showing every link, and pressing it again closes it", async ({ page }, testInfo) => {
  await open(page, "/");
  await press(page, testInfo);
  await expectOpen(page);
  for (const name of ["home", "projects", "about"]) await expect(menuLink(page, name)).toBeVisible();
  await expect(menuLink(page, "listening")).toHaveCount(0);

  await press(page, testInfo);
  await expectClosed(page);
});

test("a press outside closes it", async ({ page }, testInfo) => {
  await open(page, "/");
  await press(page, testInfo);
  await expectOpen(page);

  if (testInfo.project.name === "iphone") await page.touchscreen.tap(300, 40);
  else await page.mouse.click(1000, 40);
  await expectClosed(page);
});

test("following a link closes it and the new page's link becomes current", async ({ page }, testInfo) => {
  await open(page, "/");
  await press(page, testInfo);
  if (testInfo.project.name === "iphone") await menuLink(page, "projects").tap();
  else await menuLink(page, "projects").click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(crumb(page).locator('[aria-current="page"]')).toHaveText("Projects");
});

test("a route change closes it and resets the toggle to Menu", async ({ page }, testInfo) => {
  await open(page, "/");
  await press(page, testInfo);
  await expectOpen(page);
  await menuLink(page, "about").click();
  await expect(page).toHaveURL(/\/about$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expectClosed(page);
  await expect(currentLink(page)).toHaveText("home");
});

test.describe("keyboard", () => {
  test.skip(({ isMobile }) => isMobile, "keyboard paths are checked on the desktop profile");

  test("after the skip link, the name and work with me, the toggle is the next tab stop; Enter opens it and the links follow it in tab order", async ({ page }) => {
    await open(page, "/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "skip to content" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "laurens kersbergen", exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("banner").getByRole("link", { name: "work with me" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(toggle(page)).toBeFocused();
    await expect(toggle(page)).toHaveAttribute("aria-expanded", "false");

    await page.keyboard.press("Enter");
    await expectOpen(page);
    for (const name of ["home", "projects", "about"]) {
      await page.keyboard.press("Tab");
      await expect(menuLink(page, name)).toBeFocused();
    }
  });

  test("Enter on the Close toggle closes it, and focus stays on the toggle", async ({ page }) => {
    await open(page, "/");
    await toggle(page).focus();
    await page.keyboard.press("Enter");
    await expectOpen(page);
    await page.keyboard.press("Enter");
    await expectClosed(page);
    await expect(toggle(page)).toBeFocused();
  });

  test("Escape closes it and returns focus to the toggle", async ({ page }) => {
    await open(page, "/");
    await toggle(page).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(menuLink(page, "home")).toBeFocused();

    await page.keyboard.press("Escape");
    await expectClosed(page);
    await expect(toggle(page)).toBeFocused();
  });

  test("focus leaving the menu closes it", async ({ page }) => {
    await open(page, "/");
    await toggle(page).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(menuLink(page, "home")).toBeFocused();

    // On past the last link, out of the menu into the page.
    for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
    expect(await focusInsideList(page)).toBe(false);
    await expectClosed(page);
  });

  test("while collapsed, the hidden links can't be focused", async ({ page }) => {
    await open(page, "/");
    await toggle(page).focus();
    await page.keyboard.press("Tab");
    await expect(toggle(page)).not.toBeFocused();
    expect(await focusInsideList(page)).toBe(false);
    await expect(island(page).locator("ul")).toHaveAttribute("inert", "");
  });
});

test.describe("mouse and trackpad", () => {
  test.skip(({ isMobile }) => isMobile, "hover only applies to fine pointers");

  test("hovering does not open it", async ({ page }) => {
    await open(page, "/");
    await toggle(page).hover();
    await page.waitForTimeout(500);
    await expect(toggle(page)).toHaveAttribute("aria-expanded", "false");
    // Still the collapsed pill, its links see-through (Playwright counts opacity 0 as visible).
    await expect(island(page)).toHaveCSS("width", "82px");
    await expect(island(page).getByRole("listitem").first()).toHaveCSS("opacity", "0");
  });
});

test("with reduced motion, opening still expands it and shows the links", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/");
  await press(page, testInfo);
  await expectOpen(page);
  for (const item of await island(page).getByRole("listitem").all()) {
    await expect(item).toHaveCSS("opacity", "1");
  }
  await expect(menuLink(page, "projects")).toBeVisible();
});

test("on phones, scrolling down past 80px hides it and scrolling back up shows it; on desktop it stays", async ({ page }, testInfo) => {
  if (testInfo.project.name === "desktop") await page.setViewportSize({ width: 1280, height: 480 });
  await open(page, "/");
  const scrollTo = (y: number) => page.evaluate((top) => window.scrollTo(0, top), y);

  await scrollTo(40);
  await scrollTo(300);
  if (testInfo.project.name === "iphone") {
    await expect(island(page)).toHaveCSS("opacity", "0");
    await expect(island(page)).toHaveCSS("pointer-events", "none");
  } else {
    await page.waitForTimeout(400);
    await expect(island(page)).toHaveCSS("opacity", "1");
  }

  // Back up by 80px (over the 60px it waits for) shows it again.
  await scrollTo(220);
  await expect(island(page)).toHaveCSS("opacity", "1");
  await expect(island(page)).toHaveCSS("pointer-events", "auto");
});

test("the collapsed toggle never covers the page title", async ({ page }) => {
  {
    await open(page, "/");
    const title = (await page.locator("main h1").first().boundingBox())!;
    const bar = (await island(page).boundingBox())!;
    const overlaps = title.x < bar.x + bar.width && bar.x < title.x + title.width && title.y < bar.y + bar.height && bar.y < title.y + title.height;
    expect(overlaps, "the title overlaps the menu").toBe(false);
  }
});

// The page's content edges: the sides of the frame (.shell) inside its gutters, where the headline,
// the section headings and the cards start and end.
const contentEdges = (page: Page) =>
  page.locator("main .shell").first().evaluate((shell) => {
    const box = shell.getBoundingClientRect();
    const style = getComputedStyle(shell);
    return { left: box.left + parseFloat(style.paddingLeft), right: box.right - parseFloat(style.paddingRight) };
  });

test("it sits at the top, ending on the page's right content edge, and opens downward", async ({ page }) => {
  await page.goto("/");
  const closed = (await island(page).boundingBox())!;
  expect(Math.abs(closed.x + closed.width - (await contentEdges(page)).right)).toBeLessThanOrEqual(0.5);
  expect(closed.y).toBeLessThanOrEqual(40);

  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-expanded", "true");
  // Let the springs settle before measuring the open panel.
  await page.waitForTimeout(900);
  const opened = (await island(page).boundingBox())!;
  expect(opened.y).toBeLessThanOrEqual(closed.y);
  // Three links under the toggle on desktop (about 95px); phones add the "work with me" row.
  expect(opened.y + opened.height).toBeGreaterThan(closed.y + closed.height + 80);
  expect(Math.abs(opened.x + opened.width - (closed.x + closed.width))).toBeLessThanOrEqual(5);
});

test.describe("the name", () => {
  const name = (page: Page) => page.getByRole("banner").getByRole("link", { name: "laurens kersbergen", exact: true });

  test("is marked current on the homepage, and the breadcrumb's name leads back to it", async ({ page }, testInfo) => {
    await page.goto("/about");
    const home = crumb(page).getByRole("link", { name: "laurens kersbergen" });
    if (testInfo.project.name === "iphone") await home.tap();
    else await home.click();
    await expect(page).toHaveURL(/\/$/);
    await expect(name(page)).toHaveAttribute("aria-current", "page");
  });

  test("starts on the page's left content edge, level with the collapsed menu and the same height", async ({ page }) => {
    await open(page, "/");
    const viewport = page.viewportSize()!;
    // At the test's own width, and wider than the frame (1440px), where the content edge moves in.
    for (const width of [viewport.width, 1728]) {
      await page.setViewportSize({ width, height: viewport.height });
      const pill = (await name(page).boundingBox())!;
      const menu = (await island(page).boundingBox())!;
      expect(pill.y).toBe(menu.y);
      expect(pill.height).toBe(menu.height);
      // On the line the headline and the cards start on, and as far in as the menu is from the right.
      expect(Math.abs(pill.x - (await contentEdges(page)).left)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(pill.x - (width - menu.x - menu.width))).toBeLessThanOrEqual(1);
    }
    await page.setViewportSize(viewport);
    await expect(name(page)).toHaveCSS("border-radius", await island(page).evaluate((nav) => getComputedStyle(nav).borderRadius));
  });

  test("never covers the page title", async ({ page }) => {
    {
      await page.goto("/");
      const title = (await page.locator("main h1").first().boundingBox())!;
      const pill = (await name(page).boundingBox())!;
      const overlaps = title.x < pill.x + pill.width && pill.x < title.x + title.width && title.y < pill.y + pill.height && pill.y < title.y + title.height;
      expect(overlaps, "the title overlaps the name").toBe(false);
    }
  });
});
