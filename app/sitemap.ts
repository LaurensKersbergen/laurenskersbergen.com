import type { MetadataRoute } from "next";
import { pageUpdated } from "@/lib/profile";
import { getProjects } from "@/lib/projects";
import { siteUrl } from "@/lib/site";

/**
 * Every page that should be found in search, on www (where the site lives): the pages the menu
 * links to and each published project. /listening is left out, as it asks not to be indexed
 * (app/listening/page.tsx), and the development-only /stage pages are never listed. Neither are the
 * pages' markdown twins (/about.md and the rest), which name the page as their canonical address.
 *
 * lastModified is the date a page's words last changed, set by hand: pageUpdated in lib/profile.ts
 * for the three pages, a project's frontmatter `updated` for each project. Never the build's date,
 * which would claim a change on every deploy and teach search engines to ignore the field; and not
 * git's, which a Vercel build can't see (it clones shallowly). A project without a date has none.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = (["/", "/projects", "/about"] as const).map((path) => ({
    url: path === "/" ? siteUrl : `${siteUrl}${path}`,
    lastModified: pageUpdated[path],
  }));

  const projects = getProjects().map((project) => ({
    url: `${siteUrl}/projects/${project.slug}`,
    ...(project.updated ? { lastModified: project.updated } : {}),
  }));

  return [...pages, ...projects];
}
