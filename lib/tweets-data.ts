import { getTweets as getReal, type Tweet } from "@/lib/tweets";
import { tweets as made } from "@/lib/sample";

/**
 * The posts to show: his own from X, and until that is connected the made-up ones in lib/sample.ts,
 * so a preview still shows the layout. The live site never shows made-up posts: there, none.
 */
export async function getTweets(): Promise<Tweet[]> {
  const real = await getReal();
  return real ?? (process.env.VERCEL_ENV === "production" ? [] : made);
}
