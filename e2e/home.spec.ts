import { expect, test } from "@playwright/test";
import { principles } from "../lib/approach";
import { getProducts } from "../lib/products";
import { homeLead } from "../lib/profile";
import { getProjects } from "../lib/projects";
import { bookingUrl, socials } from "../lib/site";

// The suite runs against a production build, so read the content the way production does.
const published = getProjects("production");

test("the left column says who he is, and leads to a call, the about page and his profiles", async ({ page }) => {
  await page.goto("/");
  const aside = page.getByRole("complementary");
  await expect(aside.getByRole("heading", { level: 1 })).toHaveText("Laurens Kersbergen");
  await expect(aside.getByText(homeLead)).toBeVisible();
  await expect(aside.getByRole("link", { name: "Work with me" })).toHaveAttribute("href", bookingUrl);
  for (const social of socials) await expect(aside.getByRole("link", { name: social.label })).toHaveAttribute("href", social.href);
  // It says all the footer would, so the footer stays away here.
  await expect(page.getByRole("contentinfo")).toBeHidden();

  await aside.getByRole("link", { name: "More about me" }).click();
  await expect(page).toHaveURL(/\/about$/);
});

test("selected work shows every project in order, each card opening its page", async ({ page }) => {
  await page.goto("/");
  const work = page.getByRole("region", { name: "Selected work" });
  const cards = work.locator(".showcase-card");
  await expect(cards).toHaveCount(published.length);
  for (const [i, project] of published.entries()) {
    await expect(cards.nth(i)).toHaveAttribute("href", `/projects/${project.slug}`);
    await expect(cards.nth(i).getByRole("heading", { level: 3 })).toHaveText(project.title);
  }
  await expect(work.getByRole("link", { name: "All projects" })).toHaveAttribute("href", "/projects");

  await cards.first().click();
  await expect(page).toHaveURL(`/projects/${published[0].slug}`);
});

test("the projects list names every product, linking those with a page", async ({ page }) => {
  await page.goto("/");
  const rows = page.getByRole("region", { name: "Projects", exact: true }).getByRole("listitem");
  const products = getProducts(published);
  await expect(rows).toHaveCount(products.length);
  for (const [i, product] of products.entries()) {
    await expect(rows.nth(i)).toContainText(product.name);
    await expect(rows.nth(i)).toContainText(product.line);
    if (product.href) await expect(rows.nth(i).getByRole("link")).toHaveAttribute("href", product.href);
    else await expect(rows.nth(i).getByRole("link")).toHaveCount(0);
  }
});

test("the health tile leads to the health page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "All health data" }).click();
  await expect(page).toHaveURL(/\/health$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Health");
  for (const name of ["Recovery", "Sleep", "Training"]) await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
});

test("an Approach card turns over to its text", async ({ page, isMobile }) => {
  await page.goto("/");
  const card = page.locator(".approach__card").first();
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveAttribute("data-in", "");
  if (isMobile) await card.tap();
  else await card.hover();
  await expect(card).toHaveAttribute("data-flipped", "true");
  await expect(card).toContainText(principles[0].text);
});
