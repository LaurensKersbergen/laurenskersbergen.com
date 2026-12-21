import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/*
 * The AI crawlers, each by name. They are allowed already by the rule for everyone, so naming them
 * changes nothing today; it records a decision rather than a default. The site is here so people
 * (and the agents people send) can find out who Laurens is and what he works on, and answer
 * engines quote what they were allowed to read, so every one of them may read every page: the
 * search crawlers that cite pages (OAI-SearchBot, Claude-SearchBot, PerplexityBot), the agents
 * fetching a page for someone (ChatGPT-User, Claude-User, Perplexity-User), and the crawlers that
 * gather training data (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot,
 * meta-externalagent, Bytespider). To shut one out later, give it `disallow: "/"` here rather than
 * removing it, so the choice stays written down. Each keeps out of the API, as everyone does; a
 * crawler follows only the group that names it, so each group says so again.
 */
const aiCrawlers = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "meta-externalagent",
  "Bytespider",
];

/** Everything but the API routes, which aren't pages; and where the sitemap is, on www. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: "/api/",
      },
      {
        userAgent: aiCrawlers,
        allow: "/",
        disallow: "/api/",
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
