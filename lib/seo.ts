import type { Metadata } from "next";
import { markdownPath } from "@/lib/markdown-routes";
import { knowsAbout, occupation, pageUpdated, summary, work, type Job } from "@/lib/profile";
import { email, siteDescription, siteName, siteTitle, siteUrl, socials, xHandle } from "@/lib/site";

/**
 * One page's metadata, complete: its title and description, its canonical URL and the same words
 * for link previews (Open Graph and X). Every page builds its metadata here, because in Next.js a
 * page's openGraph or twitter replaces the layout's whole object rather than merging into it, so
 * a page that set only some of it would drop the site name, locale and card type, and the
 * preview image with them. So each page names its image: the site's (app/opengraph-image.tsx), or
 * for a project or a post the one its own opengraph-image file draws.
 *
 * An indexed page also names its markdown twin (<link rel="alternate" type="text/markdown">): the
 * same words for AI agents and answer engines (lib/markdown.ts, middleware.ts).
 */
export function pageMetadata({
  title,
  description = siteDescription,
  path,
  article,
  image,
  index = true,
}: {
  /** Leave out on the homepage, which takes the site's own title. */
  title?: string;
  description?: string;
  /** The page's path, e.g. "/about": its canonical URL on www. */
  path: string;
  /** For a post: when it was published (and changed), so previews and search read it as an article. */
  article?: { publishedTime: string; modifiedTime?: string };
  /** The page's own preview image route, when it has one (e.g. "/projects/miro/opengraph-image"). */
  image?: string;
  /** False keeps the page out of search results; its links are still followed. It has no markdown twin. */
  index?: boolean;
}): Metadata {
  const previewImage = { url: image ?? "/opengraph-image", width: 1200, height: 630, alt: title ? `${title} | ${siteName}` : siteTitle };
  const fullTitle = title ? `${title} | ${siteName}` : siteTitle;
  description = clip(description);
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path, ...(index ? { types: { "text/markdown": markdownPath(path) } } : {}) },
    ...(index ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName,
      locale: "en_US",
      images: [previewImage],
      ...(article
        ? { type: "article", publishedTime: article.publishedTime, modifiedTime: article.modifiedTime, authors: [`${siteUrl}/about`] }
        : { type: "website" }),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      site: xHandle,
      creator: xHandle,
      images: [previewImage],
    },
  };
}

/** Search results show about 160 characters of a description: longer ones end at a word, with "…". */
export function clip(text: string, max = 160) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, clean.lastIndexOf(" ", max - 1)).replace(/[,.;:]$/, "")}…`;
}

/*
 * Structured data (JSON-LD). Every fact in it is on the page it describes or in the footer under
 * it. A page's graph carries each node it points at, since a search engine reads one page at a time.
 */

/** Laurens, as structured data: one node the other pages' data points at by its @id. */
export const personId = `${siteUrl}/#person`;
export const websiteId = `${siteUrl}/#website`;

/**
 * A job as a dated role, in schema.org's Role pattern: the property (worksFor, alumniOf) holds a
 * Role carrying the title and years, and the Role holds the organization under the same property.
 * Years only, as the pages show them. Vinla is the company he founded, so he is its founder.
 */
function role(job: Job, property: "worksFor" | "alumniOf") {
  return {
    "@type": job.founder ? "OrganizationRole" : "EmployeeRole",
    roleName: job.title,
    startDate: String(job.startYear),
    ...(job.endYear === null ? {} : { endDate: String(job.endYear) }),
    [property]: {
      "@type": "Organization",
      name: job.organization,
      ...(job.url ? { url: job.url } : {}),
      ...(job.founder ? { founder: { "@id": personId } } : {}),
    },
  };
}

/*
 * Who he is (description, from lib/profile.ts), what he knows about, his occupation, and his work
 * as dated roles: the current job under worksFor, the ones before under alumniOf. All of it is on
 * the about page (its lead, prose and work rows).
 */
export const person = {
  "@type": "Person",
  "@id": personId,
  name: siteName,
  url: siteUrl,
  mainEntityOfPage: `${siteUrl}/about`,
  image: `${siteUrl}/images/laurens-portrait.webp`,
  description: summary,
  jobTitle: "Product Manager",
  worksFor: work.filter((job) => job.endYear === null).map((job) => role(job, "worksFor")),
  alumniOf: work.filter((job) => job.endYear !== null).map((job) => role(job, "alumniOf")),
  hasOccupation: {
    "@type": "Occupation",
    name: occupation.name,
    description: occupation.description,
    occupationLocation: { "@type": "City", name: "Amsterdam" },
  },
  knowsAbout,
  address: { "@type": "PostalAddress", addressLocality: "Amsterdam", addressCountry: "NL" },
  email: `mailto:${email}`,
  sameAs: socials.filter((social) => social.href.startsWith("http")).map((social) => social.href),
};

export const website = {
  "@type": "WebSite",
  "@id": websiteId,
  url: siteUrl,
  name: siteName,
  description: siteDescription,
  inLanguage: "en",
  publisher: { "@id": personId },
};

type Crumb = { name: string; path: string };

/** The way down to a page from the homepage; the last crumb is the page itself. */
function breadcrumbs(crumbs: Crumb[]) {
  const page = crumbs[crumbs.length - 1];
  return {
    "@type": "BreadcrumbList",
    "@id": `${siteUrl}${page.path}#breadcrumb`,
    itemListElement: [{ name: "Home", path: "" }, ...crumbs].map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.name,
      item: `${siteUrl}${crumb.path}`,
    })),
  };
}

/** The homepage: who the site is about, and the site, as a page with the date it last changed. */
export function homeGraph() {
  return {
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${siteUrl}/#page`,
        url: siteUrl,
        name: siteTitle,
        description: siteDescription,
        inLanguage: "en",
        isPartOf: { "@id": websiteId },
        about: { "@id": personId },
        dateModified: pageUpdated["/"],
      },
      person,
      website,
    ],
  };
}

/** The about page: a profile of Laurens. */
export function aboutGraph(description: string) {
  const url = `${siteUrl}/about`;
  return {
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": url,
        url,
        name: `About ${siteName}`,
        description,
        inLanguage: "en",
        isPartOf: { "@id": websiteId },
        mainEntity: { "@id": personId },
        dateModified: pageUpdated["/about"],
      },
      person,
      website,
    ],
  };
}

/** The health page: what it shows and whose it is. Never the readings themselves, which change by the day. */
export function healthGraph(description: string) {
  const url = `${siteUrl}/health`;
  const crumbs = breadcrumbs([{ name: "Health", path: "/health" }]);
  return {
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: `Health | ${siteName}`,
        description,
        inLanguage: "en",
        isPartOf: { "@id": websiteId },
        about: { "@id": personId },
        dateModified: pageUpdated["/health"],
        breadcrumb: { "@id": crumbs["@id"] },
      },
      crumbs,
      person,
      website,
    ],
  };
}

type ProjectData = { slug: string; title: string; intro: string; url?: string; kind?: "work" | "product"; updated?: string };

/** The projects overview: a collection, its projects in the order the page shows them. */
export function projectsGraph(projects: Pick<ProjectData, "slug" | "title">[], description: string) {
  const url = `${siteUrl}/projects`;
  const crumbs = breadcrumbs([{ name: "Projects", path: "/projects" }]);
  return {
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url,
        url,
        name: `Projects | ${siteName}`,
        description,
        inLanguage: "en",
        isPartOf: { "@id": websiteId },
        author: { "@id": personId },
        dateModified: pageUpdated["/projects"],
        breadcrumb: { "@id": crumbs["@id"] },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: projects.map((project, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: project.title,
            url: `${url}/${project.slug}`,
          })),
        },
      },
      crumbs,
      person,
      website,
    ],
  };
}

/**
 * What a project page is about, by its frontmatter's `kind`: a company he worked at (an
 * Organization), or a product he made himself (a SoftwareApplication, with him as its creator and
 * the page's intro as its description). Named as the page's title, with the site its "Visit" link
 * goes to.
 */
function projectSubject(project: ProjectData) {
  const site = project.url ? { url: project.url } : {};
  if (project.kind === "product") {
    return { "@type": "SoftwareApplication", name: project.title, ...site, description: project.intro, creator: { "@id": personId } };
  }
  return { "@type": "Organization", name: project.title, ...site };
}

/** A project page: a page by Laurens about the company or product, under Projects. */
export function projectGraph(project: ProjectData) {
  const path = `/projects/${project.slug}`;
  const url = `${siteUrl}${path}`;
  const crumbs = breadcrumbs([
    { name: "Projects", path: "/projects" },
    { name: project.title, path },
  ]);
  return {
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: `${project.title} | ${siteName}`,
        description: project.intro,
        inLanguage: "en",
        isPartOf: { "@id": websiteId },
        author: { "@id": personId },
        about: projectSubject(project),
        ...(project.updated ? { dateModified: project.updated } : {}),
        primaryImageOfPage: { "@type": "ImageObject", url: `${url}/opengraph-image`, width: 1200, height: 630 },
        breadcrumb: { "@id": crumbs["@id"] },
      },
      crumbs,
      person,
      website,
    ],
  };
}
