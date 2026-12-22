import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon, HeartIcon } from "@kit/ui";
import { socials } from "@/lib/site";
import { tweets } from "./sample";

export const xProfile = socials.find((social) => social.href.includes("x.com"))!;
const when = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export type Tweet = (typeof tweets)[number];

/**
 * One post as a thing of its own: a soft block with its words in full (text on the page, for
 * search and answer engines), and under them who wrote it, when, and how it was liked. The whole
 * block is the link to the post on X. Under a pointer it darkens a shade and an arrow comes in at
 * its corner; a press answers at once.
 */
export function TweetItem({ tweet }: { tweet: Tweet }) {
  return (
    <li>
      <a href={xProfile.href} target="_blank" rel="noopener noreferrer" className="tweet">
        <p className="tweet__text">{tweet.text}</p>
        <span className="tweet__meta">
          <Image src="/images/laurens-portrait.webp" alt="" width={1254} height={1254} sizes="20px" className="tweet__face" />
          <span>{xProfile.label}</span>
          <time dateTime={tweet.date}>{when(tweet.date)}</time>
          {/* No likes, no count: a lone "0" says nothing. Thousands get their comma. */}
          {tweet.likes > 0 && (
            <span className="tweet__likes">
              <HeartIcon size={13} />
              {tweet.likes.toLocaleString("en-US")}
            </span>
          )}
        </span>
        <span className="tweet__go" aria-hidden="true">
          <ArrowUpRightIcon size={14} />
        </span>
      </a>
    </li>
  );
}

/**
 * The three newest posts: the latest across the column in larger words, the two before it side by
 * side under it. The heading's link goes to all of them on the site.
 */
export function TweetsTile({ items = tweets }: { items?: Tweet[] }) {
  /* Nothing posted, nothing to head: the tile is not there. */
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="tweets-title" className="tile-section">
      <div className="tile-head" data-reveal>
        <h2 id="tweets-title" className="tile-title">
          Tweets
        </h2>
        <Link href="/lab/tweets" className="tile-link">
          All tweets
          <ArrowRightIcon size={14} />
        </Link>
      </div>
      <ul className="tweets tweets--lead" data-reveal>
        {items.slice(0, 3).map((tweet) => (
          <TweetItem key={tweet.id} tweet={tweet} />
        ))}
      </ul>
    </section>
  );
}
