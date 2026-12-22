import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon, buttonClass } from "@kit/ui";
import type { CSSProperties } from "react";
import { BookCall } from "@/components/book-call";
import { GithubTile } from "@/components/github-tile";
import { ShowcaseCard } from "@/components/showcase-card";
import { getProjects, toCard } from "@/lib/projects";
import { pageMetadata } from "@/lib/seo";
import { socials } from "@/lib/site";
import { timeline } from "@/lib/timeline";
import { ApproachCards } from "./approach-cards";
import { Rows } from "./rows";
import { HealthTile } from "./health-tile";
import { TweetsTile } from "./tweets";
import { getTweets } from "./tweets-data";
import "./lab.css";

/* A sketch, not a page of the site: kept out of search and out of the sitemap and the menu. */
export const metadata: Metadata = pageMetadata({ title: "Lab", path: "/lab", index: false });

/**
 * An exploration of the homepage in two columns. Who Laurens is stays in view on the left while
 * the work scrolls past on the right: the project scenes first, then a plain list of the
 * products he made himself, his latest posts, a year of GitHub, then
 * how he works. On the left, under the words: the newsletter, "work with me", the other pages
 * and where else to find him. So this page does without the site's header and footer, which
 * would only say the same again (lab.css hides them here). Every word and card
 * comes from what the homepage already uses (lib/timeline.ts, lib/approach.ts, the projects).
 */
export default async function LabPage() {
  const tweets = await getTweets();
  const projects = getProjects();
  const cards = projects.map(toCard);
  const hue = (name: string) => timeline.find((entry) => entry.name === name)?.color;

  /* One plain list: the products he made himself, from the projects. The jobs are the cards above.
     A card's line says what he did there; a row here says what the product does, like the rows
     under it, so a product with a page brings its own pitch. */
  const pitch: Record<string, string> = { hori: "Plan your vegetable garden in 3D" };
  const products = projects
    .filter((project) => project.kind === "product")
    .map((project) => ({ name: project.title, line: pitch[project.slug] ?? project.tagline, when: "", href: `/projects/${project.slug}`, color: (hue("Side projects") ?? project.color) as string }));
  /* Products he made that have no page here yet, so their rows don't link anywhere. */
  const more = [
    { name: "Olna", line: "Your lifelong health memory, on a server you choose", when: "" },
    { name: "Soundbite", line: "A memory of the podcasts you heard, for your AI agents", when: "" },
    { name: "Workmates", line: "Share your workouts and see each other show up", when: "" },
    { name: "Fitical", line: "Healthy snacks, delivered to your door", when: "" },
  ].map((row) => ({ ...row, color: (hue("Side projects") ?? "slate") as string }));
  const lists = [{ id: "lab-products", title: "Projects", rows: [...products, ...more] }];

  return (
    <div className="page-top shell lab">
      <aside className="lab__aside" data-reveal>
        <Image src="/images/laurens-portrait.webp" alt="An engraved portrait of Laurens Kersbergen, smiling" width={1254} height={1254} priority sizes="96px" className="lab__portrait" />
        <h1 className="lab__name">Laurens Kersbergen</h1>
        <p className="lab__lead">Product manager in Amsterdam. AI and core product at Miro, after years in growth from my own shop to KPN.</p>
        <p className="lab__lead lab__lead--muted">I also build products on my own, and now and then I write notes on building with AI.</p>
        <BookCall className={`${buttonClass({ variant: "primary" })} lab__cta`}>
          Work with me
          <ArrowUpRightIcon size={14} />
        </BookCall>
        <div className="lab__foot">
          <nav aria-label="Elsewhere and privacy" className="lab__social">
            {socials.map((social) => (
              <a key={social.label} href={social.href} {...(social.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>
                {social.label}
              </a>
            ))}
            <Link href="/privacy">Privacy</Link>
          </nav>
        </div>
      </aside>

      <div className="lab__main">
        <section aria-labelledby="lab-work">
          <div className="lab__head" data-reveal>
            <h2 id="lab-work" className="lab__title">
              Selected work
            </h2>
          </div>
          <ul className="lab__cards showcase-grid">
            {cards.map((project, i) => (
              <li key={project.slug} data-reveal style={{ "--reveal-delay": `${(i % 2) * 90}ms` } as CSSProperties}>
                <ShowcaseCard project={project} />
              </li>
            ))}
          </ul>
        </section>

        {lists.map((list) => (
          <section key={list.id} aria-labelledby={list.id} className="lab__section">
            <h2 id={list.id} className="lab__title lab__head" data-reveal>
              {list.title}
            </h2>
            <Rows rows={list.rows} />
          </section>
        ))}

        <TweetsTile items={tweets} />

        <HealthTile />

        <GithubTile />

        <section aria-labelledby="lab-approach" className="lab__section">
          <h2 id="lab-approach" className="lab__title" data-reveal>
            Approach
          </h2>
          <ApproachCards />
        </section>
      </div>
    </div>
  );
}
