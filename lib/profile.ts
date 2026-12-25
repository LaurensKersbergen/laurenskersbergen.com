import { bookingUrl, email } from "@/lib/site";
import { timeline, type TimelineEntry } from "@/lib/timeline";

/*
 * Who Laurens is, in words, for everything that describes him rather than shows him: the about
 * page's prose, the structured data (lib/seo.ts), and the plain-text versions of the
 * pages that answer engines and AI agents read (/llms.txt and the .md pages, lib/markdown.ts). One
 * place, so the page a person reads and the summary an agent reads cannot drift apart.
 *
 * Every line here is a fact the site already shows: the about page, the timeline (lib/timeline.ts)
 * or a project's frontmatter (content/projects). Two identities lead, in this order: the AI product
 * manager, at Miro, and the entrepreneur who builds products on his own. He calls himself an AI
 * product manager; the job title he holds is Product Manager, never "lead" or "senior" (lib/seo.test.ts and e2e/seo.spec.ts check). What he
 * offers a team is said in the homepage's own words (lib/approach.ts, "Full time or fractional"):
 * he joins teams as their AI product lead, full time or a few days a week. That is the line a
 * recruiter's agent looks for, so the summary and the background carry it.
 */

/** One sentence, for the top of /llms.txt and the person's description in the structured data. */
export const summary =
  "Laurens Kersbergen is an AI product manager in Amsterdam, working on core product and AI at Miro, and an internet entrepreneur who builds products on his own with AI. He joins teams as their AI product lead, full time or a few days a week.";

/** The longer version: what he does now, what he builds on his own, and how he got here. */
export const background = [
  "At Miro, since 2022, he started in growth, with experiments on the website, signup, onboarding and activation. Now he works on core product and AI: the tables teams plan in, and how AI agents read and edit them.",
  "He starts every AI product from what the model can really do, measured by evals he writes before anything ships. He reads the traces when it fails, weighs quality against speed and cost, and builds so each new model makes the product better.",
  "He founded Vinla, a web agency that grew to 40 clients (2011 to 2018), and still builds products on his own, lately Hori, a 3D planner for his vegetable garden that he designed and built. When an idea needs testing he builds the prototype himself, these days with Claude Code and Codex.",
  "Before Miro he was product manager at Growth Tribe, on the first release of its learning platform (2021 to 2022), and a founding member of KPN's growth team (2018 to 2021).",
  "He joins teams as their AI product lead, full time or a few days a week, working inside the team from the first spec to what ships. Recruiters and founders can book a 30-minute call or email him.",
];

/**
 * What he knows about, for the structured data's knowsAbout: each one named on the about page or
 * the homepage (the lead, the prose, the work and Approach).
 */
export const knowsAbout = [
  "Product management",
  "AI product management",
  "AI agents",
  "Evals for AI products",
  "AI product leadership",
  "Fractional product management",
  "Core product",
  "Growth",
  "Growth experiments",
  "Signup, onboarding and activation",
  "Prototyping with AI",
  "Claude Code",
  "Codex",
  "Entrepreneurship",
  "Building side projects",
];

/** His occupation, as the about page's lead says it. The title is Product Manager. */
export const occupation = {
  name: "Product Manager",
  description: "Product manager on core product and AI at Miro: the tables teams plan in, and how AI agents read and edit them.",
};

/*
 * The work history, from the timeline, with the words the structured data needs on top: the title
 * he held (each one said on the about page or the project page) and the company's site (the same
 * address as the project's frontmatter, which lib/profile.test.ts checks). Years only, as the pages
 * show them: the months in lib/timeline.ts's comment are not on any page.
 */
const roles: Record<string, { title: string; url?: string; founder?: boolean }> = {
  Miro: { title: "Product Manager", url: "https://miro.com" },
  "Growth Tribe": { title: "Product Manager", url: "https://www.growthtribe.io" },
  KPN: { title: "Founding member of the growth team", url: "https://www.kpn.com" },
  Vinla: { title: "Founder", founder: true },
};

export interface Job {
  organization: string;
  /** The title, for the structured data's roleName. */
  title: string;
  /** What he did there, in the timeline's words. */
  summary: string;
  /** The years as the timeline says them: "Since 2022", "2011 to 2018". */
  label: string;
  startYear: number;
  /** Null while it's still going. */
  endYear: number | null;
  /** The company's own site. */
  url?: string;
  /** The project page on this site, when there is one. */
  href?: string;
  founder: boolean;
}

/* Every row of the timeline but the side projects, which are products rather than jobs. */
export const work: Job[] = timeline
  .filter((entry): entry is TimelineEntry => entry.name !== "Side projects" && entry.name in roles)
  .map((entry) => ({
    organization: entry.name,
    title: roles[entry.name].title,
    summary: entry.role,
    label: entry.label,
    startYear: Math.floor(entry.from),
    endYear: entry.to === null ? null : Math.floor(entry.to),
    url: roles[entry.name].url,
    href: entry.href,
    founder: roles[entry.name].founder ?? false,
  }));

/*
 * The about page's words, which the page renders and /about.md repeats. No-break spaces (\u00A0)
 * keep a short word from hanging at the end of a line on the page; the markdown turns them back
 * into spaces.
 */
export const aboutLead = {
  who: "I'm Laurens Kersbergen, an\u00A0AI product manager in\u00A0Amsterdam.",
  now: "I\u00A0work on core product and AI at Miro: the tables teams plan in, and how AI agents read and edit them.",
};

export const aboutProse = [
  "I came to product through growth. I\u00A0founded Vinla, a web agency that grew to 40 clients, then helped start KPN's growth team. At Miro I began with experiments on the website, signup, onboarding and activation, before moving to the product\u00A0itself.",
  "Building a company on very little money taught me to stay close to customers, ship early and ship super fast. I like technically hard problems that end up simple to use, and I care about the details that make a\u00A0product feel right. When an idea needs testing I build the prototype myself, these days with Claude Code and Codex. Vinla made me an entrepreneur, and I still build products on my own, lately Hori, a 3D planner for my vegetable\u00A0garden.",
  "I live in Amsterdam with my partner, our two-year-old daughter, and our cat Dries. In\u00A0my free time, you can find me doing CrossFit, competing in HYROX races, or cooking for friends. I'm also down the barista rabbit hole, pulling god-shot double espressos every\u00A0morning.",
];

/** The line above the two ways to reach him, at the foot of the about page. */
export const aboutContact = "Feel free to reach out if you want to chat about AI, core\u00A0product\u00A0or\u00A0growth.";

/** The line under the projects page's title (app/projects/page.tsx), which /projects.md opens with too. */
export const projectsIntro = "Work by Laurens Kersbergen at Miro, Growth Tribe and KPN, and the side projects along the way.";

/*
 * When each page last changed in a way that matters to a reader, for the sitemap's lastModified and
 * the structured data's dateModified. Set by hand when a page's words change: a build can't tell
 * (Vercel clones the repository shallowly, so git has no history to ask). A project's date is its
 * frontmatter's `updated`.
 */
export const pageUpdated: Record<"/" | "/about" | "/projects" | "/health", string> = {
  "/": "2026-12-25",
  "/about": "2026-12-25",
  "/projects": "2026-12-21",
  "/health": "2026-12-24",
};

/** The homepage's words under his name (app/page.tsx), which /index.md opens with too. */
export const homeLead = "AI product manager in Amsterdam. Core product and AI at Miro, after years in growth from my own shop to KPN.";
export const homeAside = "I also build products on my own, and now and then I write notes on building with AI.";

/** The health page's opening (app/health/page.tsx), and /health.md's. */
export const healthIntro = "CrossFit, HYROX and enough sleep to do both.";
export const healthSource = "Tracked with Fitbit and Apple Health.";
