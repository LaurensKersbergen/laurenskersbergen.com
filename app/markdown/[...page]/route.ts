import { markdownPages, pageMarkdown } from "@/lib/markdown";
import { siteUrl } from "@/lib/site";

/*
 * Each indexed page as markdown (lib/markdown.ts), built once at build time. Nobody comes here by
 * this address: middleware.ts rewrites "/about.md", and "/about" asked for as text/markdown, to
 * "/markdown/about" (the homepage is "/markdown/index"), and answers "/markdown/…" itself with a 404.
 */

export const dynamic = "force-static";
export const dynamicParams = false;

type Params = { page: string[] };

const pagePath = (segments: string[]) => (segments.join("/") === "index" ? "/" : `/${segments.join("/")}`);

export function generateStaticParams(): Params[] {
  return markdownPages().map((path) => ({ page: path === "/" ? ["index"] : path.slice(1).split("/") }));
}

/**
 * The markdown, with the HTML page named as the canonical address (a Link header), so search
 * engines count the two as one page and show the HTML. Vary: Accept, because the page's own address
 * answers with either, depending on what's asked for.
 */
export async function GET(_request: Request, { params }: { params: Promise<Params> }) {
  const path = pagePath((await params).page);
  const markdown = pageMarkdown(path);
  if (markdown === null) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });

  const canonical = path === "/" ? siteUrl : `${siteUrl}${path}`;
  return new Response(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: `<${canonical}>; rel="canonical"`,
      Vary: "Accept",
    },
  });
}
