/*
 * Where each page's markdown lives, and when a request should get it. Kept apart from
 * lib/markdown.ts, which reads the project files from disk, because middleware.ts runs on the edge
 * and can't: this file imports nothing.
 *
 * Every page that search engines index has a markdown twin at the same address with ".md" on the
 * end (the homepage's is /index.md). The twins are built once, as static files, by a route under
 * /markdown (app/markdown/[...page]/route.ts) that the middleware rewrites to; /markdown itself is
 * not an address anyone should use, so the middleware answers it with the 404 page.
 */

/** Where the route that builds the markdown lives. */
export const markdownRoot = "/markdown";

/** A page's markdown address: "/" is "/index.md", "/about" is "/about.md". */
export const markdownPath = (pagePath: string) => (pagePath === "/" ? "/index.md" : `${pagePath}.md`);

/** The page a markdown address is the twin of, or null when it isn't one: "/index.md" is "/". */
export function pageForMarkdownPath(pathname: string): string | null {
  if (!pathname.endsWith(".md")) return null;
  const page = pathname.slice(0, -".md".length);
  if (page === "/index") return "/";
  return isPagePath(page) ? page : null;
}

/**
 * Whether an address has the shape of a page with a twin: the homepage, /about, /projects, /health or
 * one project. Whether that project exists is the markdown route's to say (it is a 404 if not).
 */
export function isPagePath(pathname: string) {
  return pathname === "/" || pathname === "/about" || pathname === "/projects" || pathname === "/health" || /^\/projects\/[a-z0-9-]+$/.test(pathname);
}

/** The internal route that builds a page's markdown: "/" is "/markdown/index". */
export const markdownRoute = (pagePath: string) => `${markdownRoot}${pagePath === "/" ? "/index" : pagePath}`;

/**
 * Whether an Accept header asks for markdown over HTML. Browsers send text/html and never
 * text/markdown, so they always get the page. An agent that lists text/markdown gets it when it
 * weighs it (q) above HTML, or the same and names it first; HTML's weight is that of text/html, or
 * failing that text/* or the wildcard. "text/markdown;q=0" refuses it.
 */
export function prefersMarkdown(accept: string | null | undefined): boolean {
  if (!accept) return false;
  const ranges = accept.split(",").map((part, index) => {
    const [type, ...params] = part.trim().toLowerCase().split(";");
    const q = params.map((param) => param.trim()).find((param) => param.startsWith("q="));
    const weight = q ? Number(q.slice(2)) : 1;
    return { type: type.trim(), q: Number.isFinite(weight) ? weight : 0, index };
  });

  const find = (...types: string[]) => {
    for (const type of types) {
      const range = ranges.find((r) => r.type === type);
      if (range) return range;
    }
    return null;
  };

  const markdown = find("text/markdown", "text/x-markdown");
  if (!markdown || markdown.q <= 0) return false;
  const html = find("text/html", "text/*", "*/*");
  if (!html) return true;
  return markdown.q > html.q || (markdown.q === html.q && markdown.index < html.index);
}
