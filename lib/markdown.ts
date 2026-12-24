import { principles } from "@/lib/approach";
import {
  aboutContact,
  aboutLead,
  aboutProse,
  background,
  healthIntro,
  healthSource,
  homeAside,
  homeLead,
  projectsIntro,
  summary,
  work,
} from "@/lib/profile";
import { getProducts } from "@/lib/products";
import { getNeighbours, getProject, getProjects, type ProjectMeta } from "@/lib/projects";
import { bookingUrl, email, siteName, siteUrl, socials } from "@/lib/site";
import { markdownPath } from "@/lib/markdown-routes";

/*
 * The site as plain markdown, for answer engines and AI agents: a twin of each indexed page
 * (served at its address plus ".md", or at its own address to a request that asks for
 * text/markdown; middleware.ts), /llms.txt as the map of them, and /llms-full.txt with all of
 * them in one file.
 *
 * Built from the same words the pages render (lib/profile.ts, lib/products.ts, lib/approach.ts
 * and the projects' frontmatter), so the two can't say different things. Only words: the project
 * pages' Stageshow scenes are pictures of made-up interfaces, full of demo text that isn't about
 * Laurens, so nothing of them comes through (a project's MDX is read for prose only, its <Scene>
 * and <Pair> tags dropped).
 */

/** An address on the site, absolute: "/" is the bare origin, as the canonical URLs are. */
const url = (path: string) => (path === "/" ? siteUrl : `${siteUrl}${path}`);

/** Page words as plain text: the no-break spaces that tune line breaks on the page become spaces. */
const plain = (text: string) => text.replace(/\u00A0/g, " ");

/** Paragraphs and blocks, one blank line apart, ending in one newline. */
const join = (...blocks: (string | false | null | undefined)[]) => `${blocks.filter(Boolean).join("\n\n").trim()}\n`;

/** The closing line of each twin: which page it is the text of. */
const source = (path: string) => `This is the text of ${url(path)}, by ${siteName}.`;

const elsewhere = () =>
  [
    "## Elsewhere",
    socials
      .filter((social) => social.href.startsWith("http"))
      .map((social) => `- [${social.label}](${social.href})`)
      .join("\n"),
  ].join("\n\n");

const contactWays = () => [`- [Book a 30-minute call](${bookingUrl})`, `- [Email ${email}](mailto:${email})`].join("\n");

/** The year words of a project, its period, as the cards show it. */
const projectLine = (project: ProjectMeta) => `${project.tagline}. ${project.period}.`;

/**
 * The homepage: his name and the lines under it, the work, the products he made himself, where his
 * health data is, Approach and the ways to get in touch. Not the live tiles (posts, health,
 * GitHub), as this file is made once a build and would go stale.
 */
export function homeMarkdown(projects = getProjects()) {
  return join(
    `# ${siteName}`,
    homeLead,
    homeAside,
    `[More about me](${url("/about")}).`,
    "## Selected work",
    projects.map((project) => `- [${project.title}](${url(`/projects/${project.slug}`)}): ${projectLine(project)}`).join("\n"),
    "## Projects",
    getProducts(projects)
      .map((product) => `- ${product.href ? `[${product.name}](${url(product.href)})` : product.name}: ${product.line}.`)
      .join("\n"),
    "## Health",
    `${healthIntro} The latest numbers are on [the health page](${url("/health")}).`,
    "## Approach",
    principles.map((principle) => `### ${principle.title}\n\n${principle.text}`).join("\n\n"),
    "## Get in touch",
    contactWays(),
    elsewhere(),
    source("/"),
  );
}

/** The about page: the lead and prose, the work and the ways to get in touch. */
export function aboutMarkdown() {
  return join(
    "# About me",
    plain(`${aboutLead.who} ${aboutLead.now}`),
    ...aboutProse.map(plain),
    "## Work",
    work
      .map((job) => {
        const name = job.href ? `[${job.organization}](${url(job.href)})` : job.organization;
        return `- ${name}, ${job.label.toLowerCase()}: ${job.summary}.`;
      })
      .join("\n"),
    "## Get in touch",
    plain(aboutContact),
    contactWays(),
    elsewhere(),
    source("/about"),
  );
}

/** The health page: what it shows and how it's measured. The numbers change by the day, so they stay on the page. */
export function healthMarkdown() {
  return join(
    "# Health",
    `${healthIntro} ${healthSource}`,
    "The page keeps itself up to date and shows:",
    [
      "- Today: scores out of 100 for recovery, sleep and strain.",
      "- Recovery: a score a day, resting heart rate variability and resting heart rate.",
      "- Sleep: bedtime and wake-up, last night's stages, and average sleep.",
      "- Training: every day's workouts, hours by sport, and recent activities.",
    ].join("\n"),
    `The numbers are on ${url("/health")}.`,
    source("/health"),
  );
}

/** The projects page: its line, then each project with its tagline, years and tags. */
export function projectsMarkdown(projects = getProjects()) {
  return join(
    "# Projects",
    projectsIntro,
    ...projects.map((project) =>
      [`## [${project.title}](${url(`/projects/${project.slug}`)})`, "", `${projectLine(project)} Tags: ${project.tags.join(", ")}.`].join("\n"),
    ),
    source("/projects"),
  );
}

/**
 * A project's MDX as prose: each line that is a JSX tag (<Scene name="…" />, <Pair>, </Pair>) and
 * each {comment} goes, so only markdown someone wrote as words is left.
 */
export function proseOf(mdx: string) {
  return mdx
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .split("\n")
    .filter((line) => !/^\s*<\/?[A-Z][^>]*>\s*$/.test(line))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** A project page: its title, intro and facts, any prose it has, and the projects either side. */
export function projectMarkdown(slug: string) {
  const project = getProject(slug);
  if (!project) return null;
  const { meta, content } = project;
  const { previous, next } = getNeighbours(slug);
  const facts = [
    `- Role: ${meta.role}`,
    `- When: ${meta.period}`,
    `- Tags: ${meta.tags.join(", ")}`,
    meta.url ? `- Website: ${meta.url}` : null,
  ].filter(Boolean);

  return join(
    `# ${meta.title}`,
    meta.intro,
    facts.join("\n"),
    proseOf(content),
    previous && next
      ? ["## More projects\n", `- Previous: [${previous.title}](${url(`/projects/${previous.slug}`)})`, `- Next: [${next.title}](${url(`/projects/${next.slug}`)})`].join("\n")
      : null,
    source(`/projects/${slug}`),
  );
}

/** Every page with a twin, by its path: the pages search engines index (app/sitemap.ts). */
export function markdownPages(projects = getProjects()) {
  return ["/", "/about", "/projects", "/health", ...projects.map((project) => `/projects/${project.slug}`)];
}

/** A page's markdown by its path, or null for a page without one. */
export function pageMarkdown(path: string): string | null {
  if (path === "/") return homeMarkdown();
  if (path === "/about") return aboutMarkdown();
  if (path === "/projects") return projectsMarkdown();
  if (path === "/health") return healthMarkdown();
  const slug = path.match(/^\/projects\/([a-z0-9-]+)$/)?.[1];
  return slug ? projectMarkdown(slug) : null;
}

/**
 * /llms.txt, in the llmstxt.org shape: his name, a one-line summary as a quote, a few paragraphs,
 * then sections of [title](address): description links to the markdown twins. The work leads with
 * the jobs (the timeline's order), then the products he made himself.
 */
export function llmsTxt(projects = getProjects()) {
  const bySlug = new Map(projects.map((project) => [`/projects/${project.slug}`, project]));
  const jobs = work.filter((job) => job.href && bySlug.has(job.href));
  const products = projects.filter((project) => project.kind === "product");

  return join(
    `# ${siteName}`,
    `> ${summary}`,
    ...background,
    "## Pages",
    [
      `- [Home](${url(markdownPath("/"))}): ${homeLead}`,
      `- [About](${url(markdownPath("/about"))}): who he is, in his own words, and his work history.`,
      `- [Projects](${url(markdownPath("/projects"))}): ${projectsIntro}`,
      `- [Health](${url(markdownPath("/health"))}): his recovery, sleep and training, kept up to date from Fitbit and Apple Health.`,
    ].join("\n"),
    "## Work",
    jobs.map((job) => `- [${job.organization}](${url(markdownPath(job.href!))}): ${job.title}, ${job.label.toLowerCase()}.${job.summary === job.title ? "" : ` ${job.summary}.`}`).join("\n"),
    "## Side projects",
    products.map((project) => `- [${project.title}](${url(markdownPath(`/projects/${project.slug}`))}): ${project.intro}${project.url ? ` Live at ${project.url}.` : ""}`).join("\n"),
    "## Contact",
    [
      `- [Email](mailto:${email}): ${email}`,
      `- [Book a 30-minute call](${bookingUrl}): a call on his calendar`,
      ...socials.filter((social) => social.href.startsWith("http")).map((social) => `- [${social.label}](${social.href}): his profile on ${new URL(social.href).hostname}`),
    ].join("\n"),
    "## Optional",
    `- [Everything in one file](${url("/llms-full.txt")}): every page above, in full, as markdown.`,
  );
}

/** /llms-full.txt: the summary, then every twin in full, one after another. */
export function llmsFullTxt(projects = getProjects()) {
  return join(
    `# ${siteName}`,
    `> ${summary}`,
    ...markdownPages(projects).map((path) => `---\n\n${pageMarkdown(path)!.trim()}`),
  );
}
