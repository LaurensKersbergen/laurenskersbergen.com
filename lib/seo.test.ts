import { describe, expect, it } from "vitest";
import { getProjects } from "./projects";
import { aboutGraph, clip, homeGraph, pageMetadata, person, projectGraph, projectsGraph } from "./seo";
import { siteDescription, siteTitle, siteUrl } from "./site";

type Node = Record<string, unknown>;
const byType = (graph: { "@graph": Node[] }, type: string) => graph["@graph"].find((node) => node["@type"] === type);

/** Every { "@id": ... } reference in a graph, wherever it sits. */
function references(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((item) => references(item, found));
  else if (value && typeof value === "object") {
    const node = value as Node;
    if (typeof node["@id"] === "string" && Object.keys(node).length === 1) found.push(node["@id"]);
    Object.values(node).forEach((item) => references(item, found));
  }
  return found;
}

describe("the site's own words", () => {
  it("fits the description in a search result, whole", () => {
    expect(siteDescription.length).toBeLessThanOrEqual(160);
    expect(clip(siteDescription)).toBe(siteDescription);
  });

  it("says product manager, not lead, and names the work as AI and core product", () => {
    for (const text of [siteTitle, siteDescription]) expect(text).not.toMatch(/lead/i);
    expect(siteDescription).toContain("product manager in Amsterdam");
    expect(siteDescription).toContain("AI and core product at Miro");
  });
});

describe("clip", () => {
  it("leaves a short description alone", () => {
    expect(clip("Short  and\nsweet.")).toBe("Short and sweet.");
  });

  it("ends a long one at a word, within 160 characters", () => {
    const clipped = clip("word ".repeat(60));
    expect(clipped.length).toBeLessThanOrEqual(160);
    expect(clipped.endsWith("word…")).toBe(true);
  });
});

describe("pageMetadata", () => {
  it("gives a page its canonical path, title and a large preview with the site's image", () => {
    const metadata = pageMetadata({ title: "About", description: "About Laurens.", path: "/about" });
    expect(metadata.title).toBe("About");
    expect(metadata.alternates?.canonical).toBe("/about");
    expect(metadata.robots).toBeUndefined();
    expect(metadata.openGraph).toMatchObject({ title: "About | Laurens Kersbergen", url: "/about", images: [{ url: "/opengraph-image", width: 1200, height: 630 }] });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("gives the homepage the site's title and description", () => {
    const metadata = pageMetadata({ path: "/" });
    expect(metadata.title).toBeUndefined();
    expect(metadata.description).toBe(siteDescription);
    expect(metadata.openGraph?.title).toBe(siteTitle);
  });

  it("keeps a page out of search when asked, its links still followed", () => {
    expect(pageMetadata({ title: "Listening", path: "/listening", index: false }).robots).toEqual({ index: false, follow: true });
  });
});

describe("structured data", () => {
  const projects = getProjects("production");

  it("describes Laurens as a product manager at Miro, in Amsterdam, with his profiles", () => {
    expect(person).toMatchObject({
      "@type": "Person",
      name: "Laurens Kersbergen",
      url: siteUrl,
      jobTitle: "Product Manager",
      worksFor: { "@type": "Organization", name: "Miro" },
      address: { "@type": "PostalAddress", addressLocality: "Amsterdam", addressCountry: "NL" },
    });
    expect(person.image).toMatch(/^https:\/\/www\.laurenskersbergen\.com\//);
    expect(person.sameAs).toContain("https://github.com/LaurensKersbergen");
    expect(person.sameAs.every((url) => url.startsWith("https://"))).toBe(true);
  });

  it("puts the person and the site on the homepage", () => {
    expect(byType(homeGraph(), "Person")).toBeDefined();
    expect(byType(homeGraph(), "WebSite")).toMatchObject({ url: siteUrl, name: "Laurens Kersbergen" });
  });

  it("makes the about page a profile of the person", () => {
    expect(byType(aboutGraph("About."), "ProfilePage")).toMatchObject({ url: `${siteUrl}/about`, mainEntity: { "@id": person["@id"] } });
  });

  it("lists every project on the overview, in order", () => {
    const list = byType(projectsGraph(projects, "Projects."), "CollectionPage")?.mainEntity as { itemListElement: Node[] };
    expect(list.itemListElement.map((item) => item.url)).toEqual(projects.map((project) => `${siteUrl}/projects/${project.slug}`));
    expect(list.itemListElement.map((item) => item.position)).toEqual(projects.map((_, i) => i + 1));
  });

  it("gives each project a page and the way down to it from the homepage", () => {
    for (const project of projects) {
      const graph = projectGraph(project);
      const url = `${siteUrl}/projects/${project.slug}`;
      expect(byType(graph, "WebPage")).toMatchObject({ url, description: project.intro, primaryImageOfPage: { url: `${url}/opengraph-image` } });
      const crumbs = byType(graph, "BreadcrumbList")?.itemListElement as Node[];
      expect(crumbs.map((crumb) => [crumb.position, crumb.name, crumb.item])).toEqual([
        [1, "Home", siteUrl],
        [2, "Projects", `${siteUrl}/projects`],
        [3, project.title, url],
      ]);
    }
  });

  it("defines every node a page points at, on that page", () => {
    for (const graph of [homeGraph(), aboutGraph("About."), projectsGraph(projects, "Projects."), projectGraph(projects[0])]) {
      const defined = graph["@graph"].map((node: Node) => node["@id"]);
      for (const id of references(graph)) expect(defined).toContain(id);
    }
  });
});
