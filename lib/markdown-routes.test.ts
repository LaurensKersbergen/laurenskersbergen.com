import { describe, expect, it } from "vitest";
import { isPagePath, markdownPath, markdownRoute, pageForMarkdownPath, prefersMarkdown } from "./markdown-routes";

describe("markdown addresses", () => {
  it("puts each page's twin at its address plus .md, the homepage's at /index.md", () => {
    expect(markdownPath("/")).toBe("/index.md");
    expect(markdownPath("/about")).toBe("/about.md");
    expect(markdownPath("/projects/miro")).toBe("/projects/miro.md");
  });

  it("finds the page a .md address is the twin of, and nothing for other addresses", () => {
    expect(pageForMarkdownPath("/index.md")).toBe("/");
    expect(pageForMarkdownPath("/about.md")).toBe("/about");
    expect(pageForMarkdownPath("/projects.md")).toBe("/projects");
    expect(pageForMarkdownPath("/projects/hori.md")).toBe("/projects/hori");
    expect(pageForMarkdownPath("/about")).toBeNull();
    expect(pageForMarkdownPath("/listening.md")).toBeNull();
    expect(pageForMarkdownPath("/projects/hori/opengraph-image.md")).toBeNull();
  });

  it("knows the pages with a twin by their shape", () => {
    for (const path of ["/", "/about", "/projects", "/health", "/projects/growth-tribe"]) expect(isPagePath(path)).toBe(true);
    for (const path of ["/listening", "/tweets", "/projects/miro/opengraph-image", "/api/spotify", "/about/"]) expect(isPagePath(path)).toBe(false);
  });

  it("builds each twin at its route under /markdown", () => {
    expect(markdownRoute("/")).toBe("/markdown/index");
    expect(markdownRoute("/projects/kpn")).toBe("/markdown/projects/kpn");
  });
});

describe("prefersMarkdown", () => {
  it("gives a browser the page", () => {
    const chrome = "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7";
    const safari = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";
    for (const accept of [chrome, safari, "*/*", "", null, undefined]) expect(prefersMarkdown(accept)).toBe(false);
  });

  it("gives an agent that asks for markdown the markdown", () => {
    expect(prefersMarkdown("text/markdown")).toBe(true);
    expect(prefersMarkdown("text/markdown, text/html;q=0.9, */*;q=0.8")).toBe(true);
    expect(prefersMarkdown("text/markdown, */*")).toBe(true);
    expect(prefersMarkdown("text/markdown, text/html")).toBe(true);
    expect(prefersMarkdown("text/x-markdown")).toBe(true);
  });

  it("gives HTML to an agent that weighs it higher, names it first, or refuses markdown", () => {
    expect(prefersMarkdown("text/html, text/markdown")).toBe(false);
    expect(prefersMarkdown("text/html, text/markdown;q=0.9")).toBe(false);
    expect(prefersMarkdown("text/markdown;q=0.5, text/*")).toBe(false);
    expect(prefersMarkdown("text/markdown;q=0")).toBe(false);
  });
});
