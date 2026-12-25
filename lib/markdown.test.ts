import { describe, expect, it } from "vitest";
import { aboutMarkdown, healthMarkdown, homeMarkdown, llmsFullTxt, llmsTxt, markdownPages, pageMarkdown, projectMarkdown, projectsMarkdown, proseOf } from "./markdown";
import { getProducts } from "./products";
import { homeAside, homeLead, summary } from "./profile";
import { getProjects } from "./projects";
import { siteUrl } from "./site";

const projects = getProjects("production");

/** Words that are only in the project scenes' made-up interfaces (components/scenes): never about Laurens. */
const sceneText = ["Apple Pay in NL", "3DS2 migration", "Priya", "Kies je snelheid", "Q3 plan", "Invoice export", "Blok 6"];

const every = () => [homeMarkdown(projects), aboutMarkdown(), healthMarkdown(), projectsMarkdown(projects), ...projects.map((project) => projectMarkdown(project.slug)!), llmsTxt(projects), llmsFullTxt(projects)];

describe("the markdown twins", () => {
  it("has one for each indexed page", () => {
    expect(markdownPages(projects)).toEqual(["/", "/about", "/projects", "/health", ...projects.map((project) => `/projects/${project.slug}`)]);
    for (const path of markdownPages(projects)) expect(pageMarkdown(path), path).toMatch(/^# /);
    for (const path of ["/listening", "/privacy", "/tweets"]) expect(pageMarkdown(path)).toBeNull();
    expect(projectMarkdown("no-such-project")).toBeNull();
  });

  it("carries none of the scenes' demo text", () => {
    for (const markdown of every()) for (const text of sceneText) expect(markdown).not.toContain(text);
  });

  it("never calls him a lead product manager", () => {
    for (const markdown of every()) expect(markdown).not.toMatch(/lead product manager/i);
  });

  it("uses whole addresses, on www, and no no-break spaces", () => {
    for (const markdown of every()) {
      expect(markdown).not.toContain("\u00A0");
      expect(markdown).not.toMatch(/\]\(\//);
    }
  });

  it("gives the homepage's words, its work and every product on it", () => {
    const home = homeMarkdown(projects);
    for (const words of [homeLead, homeAside, ...projects.map((project) => project.tagline)]) expect(home).toContain(words);
    for (const product of getProducts(projects)) expect(home).toContain(product.line);
  });

  it("gives the about page's words and work", () => {
    const about = aboutMarkdown();
    expect(about).toContain("I'm Laurens Kersbergen, an AI product manager in Amsterdam.");
    expect(about).toContain("Vinla made me an entrepreneur");
    expect(about).not.toContain("## Questions");
    for (const name of ["Miro", "Growth Tribe", "KPN", "Vinla"]) expect(about).toContain(name);
  });

  it("gives a project its intro, facts and neighbours, and none of its scene tags", () => {
    for (const project of projects) {
      const markdown = projectMarkdown(project.slug)!;
      expect(markdown).toContain(`# ${project.title}`);
      expect(markdown).toContain(project.intro);
      expect(markdown).not.toMatch(/<Scene|<Pair/);
      if (project.url) expect(markdown).toContain(project.url);
    }
  });

  it("keeps a project's own prose and drops its media tags", () => {
    expect(proseOf('<Scene name="a" />\n\n## Why\n\nSome words.\n\n<Pair>\n  <Scene name="b" />\n</Pair>\n{/* note */}')).toBe("## Why\n\nSome words.");
  });
});

describe("llms.txt", () => {
  const text = llmsTxt(projects);

  it("opens with his name, the summary as a quote, and sections of links", () => {
    expect(text.startsWith(`# Laurens Kersbergen\n\n> ${summary}\n\n`)).toBe(true);
    for (const section of ["## Pages", "## Work", "## Side projects", "## Contact", "## Optional"]) expect(text).toContain(`\n${section}\n`);
  });

  it("links each page's markdown twin", () => {
    for (const path of ["/index.md", "/about.md", "/projects.md", "/health.md", ...projects.map((project) => `/projects/${project.slug}.md`)]) expect(text).toContain(`(${siteUrl}${path})`);
  });

  it("puts every page in the full file", () => {
    const full = llmsFullTxt(projects);
    for (const path of markdownPages(projects)) expect(full).toContain(pageMarkdown(path)!.trim());
  });
});
