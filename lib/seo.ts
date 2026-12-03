import type { Metadata } from "next";
import { email, siteDescription, siteName, siteTitle, siteUrl, socials, xHandle } from "@/lib/site";

/**
 * One page's metadata, complete: its title and description, its canonical URL and the same words
 * for link previews (Open Graph and X). Every page builds its metadata here, because in Next.js a
 * page's openGraph or twitter replaces the layout's whole object rather than merging into it, so
 * a page that set only some of it would drop the site name, locale and card type, and the
 * preview image with them. So each page names its image: the site's (app/opengraph-image.tsx), or
 * for a project or a post the one its own opengraph-image file draws.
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
  /** False keeps the page out of search results; its links are still followed. */
  index?: boolean;
}): Metadata {
  const previewImage = { url: image ?? "/opengraph-image", width: 1200, height: 630, alt: title ? `${title} | ${siteName}` : siteTitle };
  const fullTitle = title ? `${title} | ${siteName}` : siteTitle;
  description = clip(description);
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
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

export const person = {
  "@type": "Person",
  "@id": personId,
  name: siteName,
  url: siteUrl,
  mainEntityOfPage: `${siteUrl}/about`,
  image: `${siteUrl}/images/laurens-portrait.webp`,
  jobTitle: "Product Manager",
  worksFor: { "@type": "Organization", name: "Miro", url: "https://miro.com" },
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

/** The homepage: who the site is about, and the site. */
export function homeGraph() {
  return { "@graph": [person, website] };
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
      },
      person,
      website,
    ],
  };
}

type ProjectData = { slug: string; title: string; intro: string; url?: string };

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
        about: { "@type": "Thing", name: project.title, ...(project.url ? { url: project.url } : {}) },
        primaryImageOfPage: { "@type": "ImageObject", url: `${url}/opengraph-image`, width: 1200, height: 630 },
        breadcrumb: { "@id": crumbs["@id"] },
      },
      crumbs,
      person,
      website,
    ],
  };
}
