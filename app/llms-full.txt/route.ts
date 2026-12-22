import { llmsFullTxt } from "@/lib/markdown";

/* /llms-full.txt: every page's markdown in one file, for an agent that wants the whole site in one
   request. Built and served the way /llms.txt is (app/llms.txt/route.ts). */

export const dynamic = "force-static";

export function GET() {
  return new Response(llmsFullTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" },
  });
}
