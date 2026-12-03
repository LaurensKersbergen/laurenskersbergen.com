import type { MetadataRoute } from "next";
import { getProjects } from "@/lib/projects";
import { siteUrl } from "@/lib/site";

/**
 * Every page that should be found in search, on www (where the site lives): the pages the menu
 * links to and each published project. /listening is left out, as it asks not to be indexed
 * (app/listening/page.tsx), and the development-only /stage pages are never listed. None has a
 * real date of change, so lastModified is left out rather than claimed every build, which search
 * engines learn to ignore.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/projects", "/about"].map((path) => ({ url: `${siteUrl}${path}` }));

  const projects = getProjects().map((project) => ({ url: `${siteUrl}/projects/${project.slug}` }));

  return [...pages, ...projects];
}
