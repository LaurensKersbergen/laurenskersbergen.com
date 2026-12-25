import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { preload } from "react-dom";
import { ArrowRightIcon, ArrowUpRightIcon, buttonClass } from "@kit/ui";
import { BookCall } from "@/components/book-call";
import { GithubTile } from "@/components/github-tile";
import { ApproachCards } from "@/components/home/approach-cards";
import { HealthTile } from "@/components/home/health-tile";
import { Rows } from "@/components/home/rows";
import { TweetsTile } from "@/components/home/tweets";
import { JsonLd } from "@/components/json-ld";
import { ShowcaseCard } from "@/components/showcase-card";
import { HORI_REST_PICTURE } from "@/lib/hori-season";
import { getProducts } from "@/lib/products";
import { homeAside, homeLead } from "@/lib/profile";
import { getProjects, toCard } from "@/lib/projects";
import { homeGraph, pageMetadata } from "@/lib/seo";
import { siteName, socials } from "@/lib/site";
import { getTweets } from "@/lib/tweets-data";
import "./home.css";

export const metadata: Metadata = pageMetadata({ path: "/" });

/**
 * The homepage in two columns. Who Laurens is stays in view on the left while the work scrolls
 * past on the right: the project scenes first, then a plain list of the products he made himself,
 * his latest posts, today's health, a year of GitHub, then how he works. On the left, under the
 * words: "work with me", the about page, and where else to find him. So this page does without
 * the site's footer, which would only say the same again (home.css hides it here). Its words are
 * in lib (profile.ts, products.ts, approach.ts, the projects), where /index.md reads them too.
 */
export default async function Home() {
  const tweets = await getTweets();
  const projects = getProjects();

  // Hori's card comes in with the first paint, so its picture is fetched first. Only on wide
  // screens: on phones the card is below the fold, and the picture keeps its ordinary priority.
  preload(HORI_REST_PICTURE, { as: "image", fetchPriority: "high", media: "(width >= 48rem)" });

  return (
    <div className="page-top shell home">
      <JsonLd data={homeGraph()} />
      <aside className="home__aside" data-reveal>
        <Image src="/images/laurens-portrait.webp" alt="An engraved portrait of Laurens Kersbergen, smiling" width={1254} height={1254} priority sizes="96px" className="home__portrait" />
        <h1 className="home__name">{siteName}</h1>
        <p className="home__lead">{homeLead}</p>
        <p className="home__lead home__lead--muted">{homeAside}</p>
        <div className="home__actions">
          <BookCall className={`${buttonClass({ variant: "primary" })} home__cta`}>
            Work with me
            <ArrowUpRightIcon size={14} />
          </BookCall>
          <Link href="/about" className={`${buttonClass({ variant: "ghost" })} home__more`}>
            More about me
          </Link>
        </div>
        <nav aria-label="Elsewhere" className="home__social">
          {socials.map((social) => (
            <a key={social.label} href={social.href} {...(social.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>
              {social.label}
            </a>
          ))}
        </nav>
      </aside>

      <div className="home__main">
        <section aria-labelledby="selected-work">
          <div className="tile-head" data-reveal>
            <h2 id="selected-work" className="tile-title">
              Selected work
            </h2>
            <Link href="/projects" className="tile-link">
              All projects
              <ArrowRightIcon size={14} />
            </Link>
          </div>
          <ul className="home__cards showcase-grid">
            {/* A cover scene has its size from CSS alone, so a card needn't wait for the scripts to come in. */}
            {projects.map(toCard).map((project) => (
              <li key={project.slug} data-reveal data-reveal-early="">
                <ShowcaseCard project={project} />
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="products" className="home__section">
          <h2 id="products" className="home__title home__head" data-reveal>
            Projects
          </h2>
          <Rows rows={getProducts(projects)} />
        </section>

        <TweetsTile items={tweets} />

        <HealthTile />

        <GithubTile />

        <section aria-labelledby="approach" className="home__section">
          <h2 id="approach" className="home__title" data-reveal>
            Approach
          </h2>
          <ApproachCards />
        </section>
      </div>
    </div>
  );
}
