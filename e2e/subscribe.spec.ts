import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./helpers";

// The newsletter card at the foot of a page. Kit is a stand-in here (e2e/kit-stub.mjs).
const field = (page: Page) => page.getByLabel("Your email address");
const message = (page: Page) => page.getByRole("group", { name: "Confirm in your inbox" });

async function send(page: Page, address: string) {
  await field(page).fill(address);
  await field(page).press("Enter");
}

test("a sent address swaps the form for a message that names it and takes the focus", async ({ page }) => {
  await page.goto("/about");
  await send(page, "jo@example.com");
  await expect(message(page)).toBeFocused();
  await expect(message(page)).toContainText("jo@example.com");
  await expect(field(page)).toBeHidden();
  await expect(page.getByRole("button", { name: "Subscribe" })).toBeHidden();
  await expectAccessible(page);
});

test("Change brings the form back with the address selected, to send another", async ({ page }) => {
  await page.goto("/about");
  await send(page, "jo@exmaple.com");
  await page.getByRole("button", { name: "Change the email address" }).click();
  await expect(message(page)).toBeHidden();
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue("jo@exmaple.com");

  await send(page, "jo@example.com");
  await expect(message(page)).toContainText("jo@example.com");
});

test("when it fails, the form stays, says so and keeps the address", async ({ page }) => {
  await page.goto("/about");
  await send(page, "broken@example.com");
  await expect(page.locator(".subscribe-note")).toContainText("That didn't work");
  await expect(field(page)).toHaveValue("broken@example.com");
  await expect(message(page)).toBeHidden();
  await expectAccessible(page);
});

for (const width of [1280, 992, 768, 375]) {
  test(`at ${width}px the card keeps its height when the message comes in`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/about");
    const height = async () => (await page.locator(".subscribe-card").boundingBox())!.height;
    const before = await height();
    await send(page, "jo@example.com");
    await expect(message(page)).toBeVisible();
    expect(await height()).toBeCloseTo(before, 0);
  });
}

test("on a phone the whole address stays in view while typing", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/about");
  await field(page).fill("jo.vanderberg@example.com");
  expect(await field(page).evaluate((input) => input.scrollWidth - input.clientWidth)).toBeLessThanOrEqual(0);
});
