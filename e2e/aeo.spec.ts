import { expect, test } from "@playwright/test";
import { getProjects } from "../lib/projects";
import { homeAside, homeLead } from "../lib/profile";

/*
 * What answer engines and AI agents read (lib/markdown.ts, middleware.ts): /llms.txt and
 * /llms-full.txt, each indexed page's markdown twin, the same page asked for as text/markdown, the
 * AI crawlers in robots.txt, and the structured data about Laurens.
 */

const site = "https://www.laurenskersbergen.com";
const published = getProjects("production");
const pages = ["/", "/about", "/projects", "/health", ...published.map((project) => `/projects/${project.slug}`)];
const twin = (path: string) => (path === "/" ? "/index.md" : `${path}.md`);

/** Words only the project scenes' made-up interfaces say (components/scenes): never about Laurens. */
const sceneText = ["Apple Pay in NL", "3DS2 migration", "Priya", "Kies je snelheid", "Invoice export", "Blok 6"];

const browserAccept = "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8";

/** What each page's twin must say: its title and the words it opens with. */
function keyFacts(path: string): string[] {
  if (path === "/") return ["# Laurens Kersbergen", "AI product manager in Amsterdam", "Core product and AI at Miro", "## Approach", "Olna"];
  if (path === "/about") return ["# About me", "I'm Laurens Kersbergen, an AI product manager in Amsterdam.", "core product and AI at Miro", "Vinla", "KPN", "Growth Tribe"];
  if (path === "/projects") return ["# Projects", ...published.map((project) => project.title)];
  if (path === "/health") return ["# Health", "CrossFit, HYROX and enough sleep to do both."];
  const project = published.find((p) => `/projects/${p.slug}` === path)!;
  return [`# ${project.title}`, project.intro];
}

test.describe("llms.txt", () => {
  test("is a markdown map of the site, with his name, a summary and both ways he works", async ({ request }) => {
    const response = await request.get("/llms.txt");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("text/plain; charset=utf-8");
    expect(response.headers()["x-robots-tag"]).toBe("noindex");
    const text = await response.text();
    expect(text).toMatch(/^# Laurens Kersbergen\n\n> Laurens Kersbergen is an AI product manager/);
    expect(text).toContain("core product and AI at Miro");
    expect(text).toContain("internet entrepreneur");
    for (const section of ["## Pages", "## Work", "## Side projects", "## Contact"]) expect(text).toContain(section);
    expect(text).not.toMatch(/lead product manager/i);
  });

  test("every link on the site in it resolves", async ({ request }) => {
    const text = await (await request.get("/llms.txt")).text();
    const links = [...text.matchAll(/\]\((https:\/\/www\.laurenskersbergen\.com[^)]*)\)/g)].map((match) => new URL(match[1]).pathname);
    expect(links.length).toBeGreaterThanOrEqual(pages.length + 1);
    for (const path of pages) expect(links).toContain(twin(path));
    for (const path of links) expect((await request.get(path)).status(), path).toBe(200);
  });

  test("llms-full.txt has every page in full", async ({ request }) => {
    const response = await request.get("/llms-full.txt");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("text/plain; charset=utf-8");
    const text = await response.text();
    for (const path of pages) for (const fact of keyFacts(path)) expect(text, `${path}: ${fact}`).toContain(fact);
    for (const words of sceneText) expect(text).not.toContain(words);
    expect(text).not.toMatch(/lead product manager/i);
  });
});

test.describe("the markdown twins", () => {
  for (const path of pages) {
    test(`${twin(path)} is ${path} as markdown, without the scenes`, async ({ request }) => {
      const response = await request.get(twin(path));
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toBe("text/markdown; charset=utf-8");
      expect(response.headers().link).toBe(`<${path === "/" ? site : `${site}${path}`}>; rel="canonical"`);
      const text = await response.text();
      for (const fact of keyFacts(path)) expect(text).toContain(fact);
      for (const words of sceneText) expect(text).not.toContain(words);
      expect(text).not.toMatch(/lead product manager/i);
      expect(text).not.toMatch(/<[A-Za-z][^>]*>/);
    });

    test(`${path} names its twin and answers in markdown when asked for it`, async ({ request, page }) => {
      await page.goto(path);
      await expect(page.locator('head link[rel="alternate"][type="text/markdown"]')).toHaveAttribute("href", `${site}${twin(path)}`);

      const markdown = await request.get(path, { headers: { Accept: "text/markdown, text/html;q=0.9" } });
      expect(markdown.status()).toBe(200);
      expect(markdown.headers()["content-type"]).toBe("text/markdown; charset=utf-8");
      expect(markdown.headers().vary).toMatch(/accept/i);
      expect(await markdown.text()).toBe(await (await request.get(twin(path))).text());

      const html = await request.get(path, { headers: { Accept: browserAccept } });
      expect(html.status()).toBe(200);
      expect(html.headers()["content-type"]).toBe("text/html; charset=utf-8");
      expect(await html.text()).toMatch(/^<!DOCTYPE html>/);
    });
  }

  test("a page without a twin, and the route that builds them, are 404s", async ({ request }) => {
    for (const path of ["/listening.md", "/tweets.md", "/projects/no-such-project.md", "/markdown/about", "/markdown/index", "/markdown"]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
    expect((await request.get("/listening", { headers: { Accept: "text/markdown" } })).headers()["content-type"]).toContain("text/html");
  });
});

test.describe("what AI crawlers are told", () => {
  test("robots.txt names each AI crawler, lets it read the pages and keeps it out of the API", async ({ request }) => {
    const text = await (await request.get("/robots.txt")).text();
    const crawlers = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "CCBot", "meta-externalagent"];
    for (const crawler of crawlers) expect(text).toContain(`User-Agent: ${crawler}\n`);
    const group = text.slice(text.indexOf("User-Agent: GPTBot"));
    expect(group).toMatch(/Allow: \/\nDisallow: \/api\//);
  });

  test("the sitemap dates each page", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    expect([...xml.matchAll(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)]).toHaveLength(pages.length);
  });
});

test.describe("the about page, for people and agents", () => {
  test("the structured data says who he is, what he knows and where he has worked", async ({ page }) => {
    await page.goto("/about");
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    const nodes = blocks.flatMap((block) => JSON.parse(block)["@graph"] as Record<string, unknown>[]);
    const person = nodes.find((node) => node["@type"] === "Person")!;
    expect(person.description).toContain("internet entrepreneur");
    expect(person.knowsAbout).toEqual(expect.arrayContaining(["AI product management", "AI agents"]));
    expect(person.hasOccupation).toMatchObject({ "@type": "Occupation", name: "Product Manager" });
    expect((person.alumniOf as { alumniOf: { name: string } }[]).map((role) => role.alumniOf.name)).toEqual(["Growth Tribe", "KPN", "Vinla"]);
    expect(JSON.stringify(person)).not.toMatch(/lead product manager/i);
  });
});

test.describe("the homepage's markdown", () => {
  test.use({ javaScriptEnabled: false });

  test("opens with the words the page opens with", async ({ page, request }) => {
    await page.goto("/");
    const markdown = await (await request.get("/index.md")).text();
    for (const words of [homeLead, homeAside]) {
      await expect(page.getByText(words)).toBeVisible();
      expect(markdown).toContain(words);
    }
  });
});
