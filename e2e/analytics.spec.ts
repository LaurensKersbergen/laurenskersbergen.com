import { gunzipSync } from "node:zlib";
import { expect, test } from "@playwright/test";

/*
 * What is counted, on the live address, as analytics runs nowhere else (lib/analytics.ts). The
 * browser is told that address is this test's server, and nothing under /relay leaves it, so no
 * test visit ever reaches PostHog.
 */
test.use({ launchOptions: { args: ["--host-resolver-rules=MAP www.laurenskersbergen.com 127.0.0.1"] } });

test("a newsletter signup is counted once, without the address", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "iphone", "WebKit can't be pointed at another server");
  // PostHog counts no bots, and a browser under test says it is one.
  await page.addInitScript(() => {
    const userAgent = navigator.userAgent.replace("Headless", "");
    Object.defineProperties(navigator, { webdriver: { value: false }, userAgentData: { value: undefined }, userAgent: { value: userAgent } });
  });
  const sent: string[] = [];
  await page.route(/\/relay\//, async (route) => {
    const body = route.request().postDataBuffer();
    if (body) sent.push(body[0] === 0x1f ? gunzipSync(body).toString() : body.toString());
    const path = new URL(route.request().url()).pathname;
    await route.fulfill({ contentType: path.endsWith(".js") ? "text/javascript" : "application/json", body: path.endsWith(".js") ? "" : "{}" });
  });

  await page.goto("http://www.laurenskersbergen.com:3100/about");
  await page.getByLabel("Your email address").fill("jo@example.com");
  await page.getByLabel("Your email address").press("Enter");
  await expect(page.getByRole("group", { name: "Confirm in your inbox" })).toBeVisible();

  const signups = () => sent.join("\n").match(/"event":"newsletter_signup"/g)?.length ?? 0;
  await expect.poll(signups, { timeout: 15_000 }).toBe(1);
  expect(sent.join("\n")).not.toContain("jo@example.com");
});
