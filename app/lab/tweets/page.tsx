import type { Metadata } from "next";
import { ArrowUpRightIcon } from "@kit/ui";
import { Breadcrumb } from "@/components/breadcrumb";
import { SubscribeCard } from "@/components/subscribe";
import { pageMetadata } from "@/lib/seo";
import { tweets } from "../sample";
import { TweetItem, xProfile } from "../tweets";
import "../lab.css";

export const metadata: Metadata = pageMetadata({ title: "Tweets (lab)", path: "/lab/tweets", index: false });

const monthOf = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

/**
 * A sketch of a page for his posts on X: every post as text on the site, newest first under the
 * month it was written, so search and answer engines can read them here.
 */
export default function TweetsPage() {
  const byMonth = new Map<string, typeof tweets>();
  for (const tweet of tweets) byMonth.set(monthOf(tweet.date), [...(byMonth.get(monthOf(tweet.date)) ?? []), tweet]);

  return (
    <div className="page-top">
      <div className="shell">
        <Breadcrumb home="/lab" trail={[{ label: "Tweets" }]} />
      </div>
      <div className="shell tweets-layout">
        <h1 className="display-xl tweets-layout__title" data-reveal>
          Tweets
        </h1>
        <div className="tweets-layout__body">
          <div className="tweets-layout__intro" data-reveal>
            <p className="intro-text">
              Short notes on AI, product and building things on my own.
            </p>
            <a href={xProfile.href} target="_blank" rel="noopener noreferrer" className="pill">
              Follow {xProfile.label}
              <ArrowUpRightIcon size={14} className="pill__icon" />
            </a>
          </div>
          {[...byMonth].map(([month, posts]) => (
            <section key={month} className="tweet-month" data-reveal>
              <h2 className="tweet-month__title">{month}</h2>
              <ul className="tweets tweets--page">
                {posts.map((tweet) => (
                  <TweetItem key={tweet.id} tweet={tweet} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
      <div className="lab-page__subscribe">
        <SubscribeCard />
      </div>
    </div>
  );
}
