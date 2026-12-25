import { NextResponse, type NextRequest } from "next/server";
import { isPagePath, markdownRoot, markdownRoute, pageForMarkdownPath, prefersMarkdown } from "@/lib/markdown-routes";

/*
 * Each indexed page in markdown, for AI agents, at two kinds of address (lib/markdown-routes.ts):
 *
 * - its own address plus ".md" (/about.md, /projects/miro.md; the homepage's is /index.md);
 * - its own address, when the request's Accept header asks for text/markdown over HTML.
 *
 * Both are rewrites to the static route that builds them (app/markdown/[...page]/route.ts), so the
 * markdown is made once at build time and the address in the bar never changes. A browser asks for
 * text/html, so it always gets the page.
 *
 * Caches: the markdown says Vary: Accept. The HTML can't: Next writes a page's Vary header itself
 * as it renders (its app-page template), over whatever middleware or next.config sets, so the
 * Vary: Accept set below survives only on the markdown. On Vercel that is enough, as middleware
 * runs ahead of its cache on every request, so the cache never sees the two answers at one key;
 * a shared cache elsewhere could, which is one reason the .md addresses exist.
 *
 * Why here and not as routes of their own: a folder can be named "about.md", but a project's twin
 * can't, as Next has no "[slug].md" segment (a folder named that is a plain name, and
 * /projects/miro.md would reach the project page as the slug "miro.md"); and the Accept header can
 * only be read before routing. One rewrite covers both, for every page.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The markdown route's own addresses aren't pages: the 404 page, as for any unknown address.
  if (pathname === markdownRoot || pathname.startsWith(`${markdownRoot}/`)) {
    return NextResponse.rewrite(new URL("/_not-a-page", request.url));
  }

  const twin = pageForMarkdownPath(pathname);
  if (twin !== null) return NextResponse.rewrite(new URL(markdownRoute(twin), request.url));

  if (isPagePath(pathname)) {
    const response = prefersMarkdown(request.headers.get("accept"))
      ? NextResponse.rewrite(new URL(markdownRoute(pathname), request.url))
      : NextResponse.next();
    response.headers.set("Vary", "Accept");
    return response;
  }

  return NextResponse.next();
}

/* Only the pages with a twin, their .md addresses and the markdown route: every other request
   (scripts, images, the API) never runs this. */
export const config = {
  matcher: ["/", "/about", "/projects", "/projects/:slug", "/health", "/:path*.md", "/markdown/:path*", "/markdown"],
};
