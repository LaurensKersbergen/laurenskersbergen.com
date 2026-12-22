import { unstable_cache } from "next/cache";
import { socials } from "@/lib/site";

/** Laurens's X profile, from the footer's links, and the name in its address. */
export const xProfile = socials.find((social) => social.href.includes("x.com"))!;
const xUser = xProfile.href.split("/").pop()!;

export interface Tweet {
  id: string;
  /** YYYY-MM-DD. */
  date: string;
  text: string;
  likes: number;
  /** The post itself on X. */
  url?: string;
}

/** The parts of X's answers this file reads (docs.x.com, GET /2/users/{id}/tweets). */
interface Link {
  url?: string | null;
  display_url?: string | null;
}
interface Post {
  id: string;
  text?: string;
  created_at?: string;
  entities?: { urls?: Link[] | null } | null;
  /** The whole text of a post longer than 280 characters; `text` stops short of it. */
  note_post?: { text: string; entities?: { urls?: Link[] | null } | null } | null;
  public_metrics?: { like_count?: number } | null;
}

const entity: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">" };

/**
 * A post's words as X shows them: each t.co link as the address it stands for, the link X adds for
 * an attached picture or video left out, and &, < and > as themselves.
 */
function wordsOf(post: Post) {
  const { text = "", entities } = post.note_post ?? post;
  let words = text;
  for (const link of [...(entities?.urls ?? []), ...(post.entities?.urls ?? [])]) {
    if (!link.url || !link.display_url) continue;
    words = words.replaceAll(link.url, /^pic\.(x|twitter)\.com\//.test(link.display_url) ? "" : link.display_url);
  }
  return words.replace(/&(amp|lt|gt);/g, (found) => entity[found]).trim();
}

/** X's list as the site shows it, newest first. A post that is only a picture has no words to show. */
export function parsePosts(posts: Post[]): Tweet[] {
  return posts
    .filter((post) => post.created_at)
    .sort((a, b) => b.created_at!.localeCompare(a.created_at!))
    .map((post) => ({
      id: post.id,
      date: post.created_at!.slice(0, 10),
      text: wordsOf(post),
      likes: post.public_metrics?.like_count ?? 0,
      url: `${xProfile.href}/status/${post.id}`,
    }))
    .filter((tweet) => tweet.text);
}

async function ask<T>(path: string): Promise<T> {
  const response = await fetch(`https://api.x.com/2/${path}`, {
    headers: { Authorization: `Bearer ${process.env.X_BEARER_TOKEN?.trim()}` },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => ({}))) as { data?: T; title?: string; detail?: string };
  if (!response.ok) throw new Error(`X answered ${response.status}: ${body.detail ?? body.title ?? "no reason given"}`);
  return body.data as T;
}

/* X bills per post read, but the same post only once a day (UTC), so asking every three hours
   costs about what asking once a day does. When X can't be reached, or the credit runs out, the
   last posts it gave stay up. */
const userId = unstable_cache(async () => (await ask<{ id: string }>(`users/by/username/${xUser}`)).id, ["x-user", xUser], { revalidate: 30 * 86400 });

const latest = unstable_cache(
  async (id: string) => {
    const query = new URLSearchParams({ max_results: "25", exclude: "replies,retweets", "post.fields": "created_at,entities,note_post,public_metrics" });
    return parsePosts((await ask<Post[] | undefined>(`users/${id}/tweets?${query}`)) ?? []);
  },
  ["x-posts"],
  { revalidate: 3 * 3600 },
);

/** The posts of the past year: an older one says little about what he does now. */
export function recent(tweets: Tweet[], now = new Date()): Tweet[] {
  const since = new Date(now);
  since.setUTCFullYear(since.getUTCFullYear() - 1);
  return tweets.filter((tweet) => tweet.date >= since.toISOString().slice(0, 10));
}

/** His posts of the past year, 25 at most, without replies and reposts. Null when there is no key
    or X never answered; empty when he hasn't posted, and then the homepage leaves the tile out. */
export async function getTweets(): Promise<Tweet[] | null> {
  if (!process.env.X_BEARER_TOKEN) return null;
  try {
    return recent(await latest(await userId()));
  } catch (error) {
    console.error("Posts from X could not be read:", error);
    return null;
  }
}
