import Link from "next/link";
import { notFound } from "next/navigation";
import { ShowcaseCard } from "@/components/showcase-card";
import { getProjects, toCard } from "@/lib/projects";
import { principles } from "@/lib/approach";
import { timeline } from "@/lib/timeline";
import { ApproachCards } from "@/components/home/approach-cards";
import { HealthTile } from "@/components/home/health-tile";
import { Rows, type Row } from "@/components/home/rows";
import { hrv, restingHeartRate, today, tweets } from "@/lib/sample";
import { TweetsTile } from "@/components/home/tweets";
import { worstCards, worstPrinciples, worstRings, worstRows, worstSeries, worstTweets } from "../fixtures";
import "../../../home.css";

const states = ["demo", "worst", "empty", "one"] as const;
type State = (typeof states)[number];

/**
 * A dev-only bench for the homepage's components: the same ones it uses, fed kind data
 * (demo), the worst realistic data (worst), nothing (empty) or exactly one of each (one), in a
 * column as wide as the home page's. Switch with the control at the bottom. Never in production.
 */
export default async function BreakPage({ params }: { params: Promise<{ state: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { state } = await params;
  if (!states.includes(state as State)) notFound();

  const demoRows: Row[] = timeline.filter((entry) => entry.name !== "Side projects").map((entry) => ({ name: entry.name, line: entry.role, when: entry.label, href: entry.href, color: entry.color }));
  const demoCards = getProjects().map(toCard);
  const data = {
    demo: { cards: demoCards, rows: demoRows, posts: tweets, rings: [...today], a: hrv, b: restingHeartRate, principles },
    worst: { cards: worstCards, rows: worstRows, posts: worstTweets, rings: worstRings, a: worstSeries.spike, b: worstSeries.single, principles: worstPrinciples },
    empty: { cards: [], rows: [], posts: [], rings: [], a: worstSeries.none, b: worstSeries.none, principles: [] },
    one: { cards: demoCards.slice(0, 1), rows: demoRows.slice(0, 1), posts: tweets.slice(0, 1), rings: [...today].slice(0, 1), a: worstSeries.single, b: worstSeries.single, principles: principles.slice(0, 1) },
  }[state as State];

  return (
    <div className="page-top shell">
      <div className="home home__main" style={{ display: "block", maxWidth: "46rem", marginInline: "auto" }}>
        <ul className="home__cards showcase-grid">
          {data.cards.map((project) => (
            <li key={project.title}>
              <ShowcaseCard project={project} />
            </li>
          ))}
        </ul>
        <section className="home__section">
          <h2 className="home__title home__head">Work</h2>
          <Rows rows={data.rows} />
        </section>
        <TweetsTile items={data.posts} />
        <HealthTile rings={data.rings} heartRateVariability={data.a} heartRate={data.b} />
        <section className="home__section">
          <h2 className="home__title">Approach</h2>
          <ApproachCards items={data.principles} />
        </section>
      </div>
      <nav aria-label="Data" style={{ position: "fixed", bottom: 16, left: "50%", transform: "translateX(-50%)", zIndex: 50, display: "flex", gap: 2, padding: 3, borderRadius: 999, background: "#e5e5e5", font: "500 13px system-ui" }}>
        {states.map((name) => (
          <Link key={name} href={`/stage/home/${name}`} style={{ padding: "6px 12px", borderRadius: 999, color: "#111", textDecoration: "none", background: name === state ? "#fff" : "transparent" }}>
            {name === "demo" ? "Demo data" : name === "worst" ? "Worst case" : name === "empty" ? "Empty" : "One"}
          </Link>
        ))}
      </nav>
    </div>
  );
}
