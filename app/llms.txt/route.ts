import { llmsTxt } from "@/lib/markdown";

/*
 * /llms.txt (llmstxt.org): a map of the site for AI agents and answer engines, who Laurens is in a
 * paragraph and a link to each page's markdown (lib/markdown.ts). Built once at build time. Plain
 * text, so a browser shows it rather than downloading it; kept out of search results (noindex),
 * where the pages themselves should be what's found.
 */

export const dynamic = "force-static";

export function GET() {
  return new Response(llmsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" },
  });
}
