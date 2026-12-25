import { describe, expect, it } from "vitest";
import { getProjects } from "./projects";
import { pageUpdated, summary } from "./profile";
import { aboutGraph, clip, healthGraph, homeGraph, pageMetadata, person, projectGraph, projectsGraph } from "./seo";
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

  it("says AI product manager, not lead, and names the work as core product and AI", () => {
    for (const text of [siteTitle, siteDescription]) expect(text).not.toMatch(/lead/i);
    expect(siteDescription).toContain("AI product manager in Amsterdam");
    expect(siteDescription).toContain("core product and AI at Miro");
  });

  it("names both ways he wants to be found: AI product work and building his own products", () => {
    expect(siteDescription).toContain("internet entrepreneur");
    expect(siteDescription).toContain("builds his own products");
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

  it("names an indexed page's markdown twin, and none for a page kept out of search", () => {
    expect(pageMetadata({ path: "/" }).alternates?.types).toEqual({ "text/markdown": "/index.md" });
    expect(pageMetadata({ title: "About", path: "/about" }).alternates?.types).toEqual({ "text/markdown": "/about.md" });
    expect(pageMetadata({ title: "Miro", path: "/projects/miro" }).alternates?.types).toEqual({ "text/markdown": "/projects/miro.md" });
    expect(pageMetadata({ title: "Listening", path: "/listening", index: false }).alternates?.types).toBeUndefined();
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
      description: summary,
      jobTitle: "Product Manager",
      worksFor: [{ "@type": "EmployeeRole", roleName: "Product Manager", startDate: "2022", worksFor: { "@type": "Organization", name: "Miro", url: "https://miro.com" } }],
      hasOccupation: { "@type": "Occupation", name: "Product Manager" },
      address: { "@type": "PostalAddress", addressLocality: "Amsterdam", addressCountry: "NL" },
    });
    expect(person.worksFor[0]).not.toHaveProperty("endDate");
    expect(person.image).toMatch(/^https:\/\/www\.laurenskersbergen\.com\//);
    expect(person.sameAs).toContain("https://github.com/LaurensKersbergen");
    expect(person.sameAs).toContain("https://www.linkedin.com/in/lvkersbergen/");
    expect(person.sameAs.every((url) => url.startsWith("https://"))).toBe(true);
  });

  it("gives his work before Miro as dated roles, Vinla as the company he founded", () => {
    type Role = { "@type": string; roleName: string; startDate: string; endDate?: string; alumniOf: Node & { name: string } };
    const alumniOf = person.alumniOf as unknown as Role[];
    expect(alumniOf.map((role) => [role.alumniOf.name, role.roleName, role.startDate, role.endDate])).toEqual([
      ["Growth Tribe", "Product Manager", "2021", "2022"],
      ["KPN", "Founding member of the growth team", "2018", "2021"],
      ["Vinla", "Founder", "2011", "2018"],
    ]);
    const vinla = alumniOf.find((role) => role.alumniOf.name === "Vinla")!;
    expect(vinla).toMatchObject({ "@type": "OrganizationRole", alumniOf: { founder: { "@id": person["@id"] } } });
  });

  it("knows about AI product work and building products, and never calls him a lead or senior", () => {
    expect(person.knowsAbout).toEqual(expect.arrayContaining(["AI product management", "AI agents", "Prototyping with AI", "Entrepreneurship"]));
    const words = JSON.stringify(person);
    expect(words).not.toMatch(/lead product manager|senior|head of|open to work|available for hire/i);
  });

  it("puts the person and the site on the homepage", () => {
    expect(byType(homeGraph(), "Person")).toBeDefined();
    expect(byType(homeGraph(), "WebSite")).toMatchObject({ url: siteUrl, name: "Laurens Kersbergen" });
  });

  it("makes the about page a profile of the person", () => {
    expect(byType(aboutGraph("About."), "ProfilePage")).toMatchObject({ url: `${siteUrl}/about`, mainEntity: { "@id": person["@id"] }, dateModified: pageUpdated["/about"] });
  });

  it("makes the health page a page about him, one step from the homepage", () => {
    const page = byType(healthGraph("Health."), "WebPage");
    expect(page).toMatchObject({ url: `${siteUrl}/health`, about: { "@id": person["@id"] }, dateModified: pageUpdated["/health"] });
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
      expect(byType(graph, "WebPage")).toMatchObject({ url, description: project.intro, dateModified: project.updated, primaryImageOfPage: { url: `${url}/opengraph-image` } });
      const crumbs = byType(graph, "BreadcrumbList")?.itemListElement as Node[];
      expect(crumbs.map((crumb) => [crumb.position, crumb.name, crumb.item])).toEqual([
        [1, "Home", siteUrl],
        [2, "Projects", `${siteUrl}/projects`],
        [3, project.title, url],
      ]);
    }
  });

  it("makes a project page about the company he worked at, or the product he made", () => {
    for (const project of projects) {
      const about = byType(projectGraph(project), "WebPage")?.about as Node;
      if (project.kind === "product") {
        expect(about).toMatchObject({ "@type": "SoftwareApplication", name: project.title, url: project.url, creator: { "@id": person["@id"] } });
      } else {
        expect(about).toMatchObject({ "@type": "Organization", name: project.title, url: project.url });
      }
    }
    expect(projects.find((project) => project.slug === "hori")?.kind).toBe("product");
  });

  it("dates every page by hand, never by the build", () => {
    for (const date of [...Object.values(pageUpdated), ...projects.map((project) => project.updated)]) expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("defines every node a page points at, on that page", () => {
    for (const graph of [homeGraph(), aboutGraph("About."), healthGraph("Health."), projectsGraph(projects, "Projects."), projectGraph(projects[0])]) {
      const defined = graph["@graph"].map((node: Node) => node["@id"]);
      for (const id of references(graph)) expect(defined).toContain(id);
    }
  });
});
