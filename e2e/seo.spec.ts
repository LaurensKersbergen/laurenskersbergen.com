import { expect, test, type Page } from "@playwright/test";
import { principles } from "../lib/approach";
import { getProjects } from "../lib/projects";

const site = "https://www.laurenskersbergen.com";
const published = getProjects("production");

/** The pages search engines should index: the site's own pages and every published project. */
const indexed = ["/", "/projects", "/about", "/health", ...published.map((project) => `/projects/${project.slug}`)];

const meta = (page: Page, selector: string) => page.locator(`head ${selector}`).first().getAttribute("content");

/** The page's JSON-LD, as the nodes of its graphs. */
async function structuredData(page: Page) {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  return blocks.flatMap((block) => JSON.parse(block)["@graph"] as Record<string, unknown>[]);
}

test.describe("what search engines and link previews read", () => {
  for (const path of indexed) {
    test(`${path} has its own title, description, canonical URL and preview`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");

      const title = await page.title();
      const description = await meta(page, 'meta[name="description"]');
      expect(title).toContain("Laurens Kersbergen");
      expect(title.length).toBeLessThanOrEqual(60);
      expect(description?.length).toBeGreaterThan(50);
      expect(description?.length).toBeLessThanOrEqual(160);
      expect(`${title} ${description}`).not.toMatch(/lead product manager/i);

      // The canonical URL is absolute, on www, with no trailing slash; the homepage is the bare origin.
      await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute("href", path === "/" ? site : `${site}${path}`);
      expect(await meta(page, 'meta[name="robots"]')).toBe("index, follow");

      expect(await meta(page, 'meta[property="og:url"]')).toBe(path === "/" ? site : `${site}${path}`);
      expect(await meta(page, 'meta[property="og:title"]')).toBe(title);
      expect(await meta(page, 'meta[property="og:description"]')).toBe(description);
      expect(await meta(page, 'meta[property="og:image:width"]')).toBe("1200");
      expect(await meta(page, 'meta[property="og:image:height"]')).toBe("630");
      expect(await meta(page, 'meta[property="og:image:alt"]')).toBeTruthy();
      expect(await meta(page, 'meta[name="twitter:card"]')).toBe("summary_large_image");

      // A project has its own preview image; the other pages share the site's.
      const image = await meta(page, 'meta[property="og:image"]');
      expect(image).toBe(path.startsWith("/projects/") ? `${site}${path}/opengraph-image` : `${site}/opengraph-image`);
      expect(await meta(page, 'meta[name="twitter:image"]')).toBe(image);

      await expect(page.locator("h1")).toHaveCount(1);
    });
  }

  test("no two pages share a title or a description", async ({ request }) => {
    const pages = await Promise.all(indexed.map(async (path) => (await request.get(path)).text()));
    const titles = pages.map((html) => html.match(/<title>([^<]*)<\/title>/)?.[1]);
    const descriptions = pages.map((html) => html.match(/<meta name="description" content="([^"]*)"/)?.[1]);
    expect(titles.every(Boolean)).toBe(true);
    expect(descriptions.every(Boolean)).toBe(true);
    expect(new Set(titles).size).toBe(indexed.length);
    expect(new Set(descriptions).size).toBe(indexed.length);
  });

  test("the preview images are 1200 by 630 PNGs", async ({ request }) => {
    for (const path of ["/opengraph-image", `/projects/${published[0].slug}/opengraph-image`]) {
      const response = await request.get(path);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toBe("image/png");
      const png = await response.body();
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    }
  });
});

test.describe("structured data", () => {
  test("the homepage describes Laurens and the site", async ({ page }) => {
    await page.goto("/");
    const nodes = await structuredData(page);
    expect(nodes.find((node) => node["@type"] === "Person")).toMatchObject({
      name: "Laurens Kersbergen",
      jobTitle: "Product Manager",
      worksFor: [{ roleName: "Product Manager", worksFor: { name: "Miro" } }],
      address: { addressLocality: "Amsterdam" },
      url: site,
    });
    expect(nodes.find((node) => node["@type"] === "WebSite")).toMatchObject({ url: site, name: "Laurens Kersbergen" });
  });

  test("the about page is a profile of him", async ({ page }) => {
    await page.goto("/about");
    const nodes = await structuredData(page);
    expect(nodes.find((node) => node["@type"] === "ProfilePage")).toMatchObject({ url: `${site}/about`, mainEntity: { "@id": `${site}/#person` } });
    expect(nodes.find((node) => node["@type"] === "Person")).toMatchObject({ "@id": `${site}/#person` });
  });

  test("the projects overview lists its projects", async ({ page }) => {
    await page.goto("/projects");
    const nodes = await structuredData(page);
    const list = nodes.find((node) => node["@type"] === "CollectionPage")?.mainEntity as { itemListElement: { url: string }[] };
    expect(list.itemListElement.map((item) => item.url)).toEqual(published.map((project) => `${site}/projects/${project.slug}`));
  });

  test("a project page says what it is and where it sits, in words the page shows", async ({ page }) => {
    const project = published[0];
    await page.goto(`/projects/${project.slug}`);
    const nodes = await structuredData(page);
    expect(nodes.find((node) => node["@type"] === "WebPage")).toMatchObject({ url: `${site}/projects/${project.slug}`, description: project.intro });
    const crumbs = nodes.find((node) => node["@type"] === "BreadcrumbList")?.itemListElement as { name: string }[];
    expect(crumbs.map((crumb) => crumb.name)).toEqual(["Home", "Projects", project.title]);
    await expect(page.getByText(project.intro)).toBeVisible();
  });
});

test.describe("the sitemap and robots.txt", () => {
  test("the sitemap lists exactly the indexed pages, on www", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(urls.sort()).toEqual(indexed.map((path) => (path === "/" ? site : `${site}${path}`)).sort());
    expect(xml).not.toContain("/stage");
    for (const path of ["/listening", "/tweets", "/privacy"]) expect(xml).not.toContain(path);
  });

  test("robots.txt allows the pages, keeps crawlers out of the API and names the sitemap", async ({ request }) => {
    const text = await (await request.get("/robots.txt")).text();
    expect(text).toMatch(/User-Agent: \*/i);
    expect(text).toContain("Allow: /");
    expect(text).toContain("Disallow: /api/");
    expect(text).toContain(`Sitemap: ${site}/sitemap.xml`);
  });

  for (const path of ["/listening", "/tweets"]) {
    test(`${path} stays up, out of search results`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      expect(await meta(page, 'meta[name="robots"]')).toBe("noindex, follow");
    });
  }

  test("the privacy page stays up, out of search results, and nothing links to it", async ({ page }) => {
    for (const path of ["/", "/about"]) {
      await page.goto(path);
      await expect(page.locator('a[href="/privacy"]')).toHaveCount(0);
    }
    const response = await page.goto("/privacy");
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText("Privacy");
    expect(await meta(page, 'meta[name="robots"]')).toBe("noindex, follow");
  });

  test("the icons and the web manifest are linked once each, and every file they name is there", async ({ page, request }) => {
    await page.goto("/");
    const head = page.locator("head");
    await expect(head.locator('link[rel="icon"][href^="/favicon.ico"]')).toHaveCount(1);
    await expect(head.locator('link[rel="icon"][type="image/png"][sizes="192x192"]')).toHaveCount(1);
    await expect(head.locator('link[rel="icon"][type="image/png"][sizes="32x32"]')).toHaveCount(1);
    await expect(head.locator('link[rel="apple-touch-icon"][sizes="180x180"]')).toHaveCount(1);
    await expect(head.locator('link[rel="manifest"]')).toHaveCount(1);
    await expect(head.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
    await expect(head.locator('meta[name="theme-color"]')).toHaveCount(2);

    const types: [string, string][] = [
      ["/favicon.ico", "image/x-icon"],
      ["/icon.png", "image/png"],
      ["/icon1.png", "image/png"],
      ["/apple-icon.png", "image/png"],
      ["/icon-512.png", "image/png"],
    ];
    for (const [path, type] of types) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      expect(response.headers()["content-type"], path).toBe(type);
    }

    const response = await request.get("/manifest.webmanifest");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/manifest+json");
    const manifest = await response.json();
    expect(manifest).toMatchObject({ name: "Laurens Kersbergen", short_name: "Laurens", start_url: "/", display: "browser", background_color: "#ffffff", theme_color: "#ffffff" });
    expect(manifest.description).toContain("product manager");
    expect(manifest.description).not.toMatch(/lead/i);
    expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(["192x192", "512x512"]);
    for (const icon of manifest.icons as { src: string; sizes: string }[]) {
      const png = await (await request.get(icon.src)).body();
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(icon.sizes);
    }
  });
});

test.describe("addresses the site no longer has", () => {
  const moved: [string, string][] = [
    ["/writing", "/"],
    ["/writing/hello-world", "/"],
    ["/writing/on-building-products", "/"],
    ["/projects/meal-planner", "/projects"],
    ["/projects/this-site", "/projects"],
  ];

  for (const [from, to] of moved) {
    test(`${from} moves to ${to} for good, in one step`, async ({ request }) => {
      const response = await request.get(from, { maxRedirects: 0 });
      expect(response.status()).toBe(308);
      expect(new URL(response.headers().location, site).pathname).toBe(to);
      expect((await request.get(to, { maxRedirects: 0 })).status()).toBe(200);
    });
  }

  test("a trailing slash moves to the address without it", async ({ request }) => {
    const response = await request.get("/about/", { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe("/about");
  });

  test("an unknown address is a real 404, kept out of search, with ways back in", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    expect(await meta(page, 'meta[name="robots"]')).toBe("noindex");
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    const ways = page.getByRole("navigation", { name: "Where to go instead" });
    await expect(ways.getByRole("link", { name: "Back to the homepage" })).toHaveAttribute("href", "/");
    await expect(ways.getByRole("link", { name: "Projects" })).toHaveAttribute("href", "/projects");
    await expect(ways.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");
  });

  test("the development-only stage pages are 404 in production", async ({ request }) => {
    for (const path of ["/stage/miro-hero", "/stage/home/worst"]) expect((await request.get(path)).status(), path).toBe(404);
  });
});

test.describe("what a crawler gets without running scripts", () => {
  test.use({ javaScriptEnabled: false });

  test("the homepage's name, projects, principles and links are in the HTML", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Laurens Kersbergen");
    for (const project of published) {
      await expect(page.locator(`a.showcase-card[href="/projects/${project.slug}"]`)).toContainText(project.title);
    }
    for (const principle of principles) {
      await expect(page.getByRole("heading", { level: 3, name: principle.title })).toHaveCount(1);
      await expect(page.getByText(principle.text)).toHaveCount(1);
    }
    for (const path of ["/projects", "/about", "/health"]) await expect(page.locator(`main a[href="${path}"]`)).toHaveCount(1);
  });

  test("a project page's title and intro are in the HTML, and its scenes stay out of the outline", async ({ page }) => {
    const project = published[0];
    await page.goto(`/projects/${project.slug}`);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(project.title);
    await expect(page.getByText(project.intro)).toBeVisible();
    // Scenes are pictures of interfaces: hidden from assistive tech, each with a description, and no headings of their own.
    await expect(page.locator(".ss-stage h1, .ss-stage h2, .ss-stage h3")).toHaveCount(0);
    expect(await page.locator(".media-stack [role=img][aria-label]").count()).toBeGreaterThan(0);
    for (const stage of await page.locator(".ss-stage").all()) {
      await expect(stage).toHaveAttribute("aria-hidden", "true");
      await expect(stage).toHaveAttribute("data-nosnippet", "");
    }
  });

  test("security headers are set", async ({ request }) => {
    const headers = (await request.get("/")).headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-frame-options"]).toBe("SAMEORIGIN");
  });
});
