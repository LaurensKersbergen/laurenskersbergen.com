import type { Card } from "@/lib/projects";
import type { Row } from "@/components/home/rows";
import type { Tweet } from "@/lib/tweets";

/*
 * Worst-case data for the homepage's components (/stage/home/worst): every value is one a real project,
 * post or tracker could produce. Long names, a one-letter name, an address with nowhere to
 * break, counts with thousands, scores at both ends and past them, series with one point or none.
 * Kept as the regression test for the next change to these components. Dev only.
 */
const card = (slug: string, scene: string, title: string, tagline: string, period: string): Card => ({ slug, scene, title, tagline, period, tags: [], color: "yellow" });

export const worstCards: Card[] = [
  card("miro", "miro", "Koninklijke Luchtvaart Maatschappij", "Rebuilding the customer experience platform for forty million travellers a year, across web, apps and airport kiosks", "September 2019 to February 2021"),
  card("hori", "hori", "X", "Posts", "2026"),
  card("growth-tribe", "growth-tribe", "Arbeitsunfähigkeitsbescheinigung", "Sick notes, digital", "Since 2022"),
  card("kpn", "kpn", "Rijksdienst voor Ondernemend Nederland", "Growth", "2018 to 2021"),
];

export const worstRows: Row[] = [
  { name: "Northwind Industries Holdings International", line: "Principal product manager for the developer platform, pricing and packaging, and the partner ecosystem", when: "September 2019 to February 2021", color: "blue", href: "/projects/miro" },
  { name: "X", line: "PM", when: "2020", color: "purple" },
  { name: "🌱 Hori", line: "Plan your vegetable garden in 3D", when: "", color: "orange", href: "/projects/hori" },
  { name: "Ærø Færgerne", line: "", when: "Since before 2018", color: "green" },
];

export const worstTweets: Tweet[] = [
  { id: "w1", date: "2026-12-19", text: "Wrote up the whole eval setup here: https://laurenskersbergen.com/writing/evals-first-prompt-second-how-i-measure-agents-before-anything-ships?utm_source=x&utm_medium=social and honestly the hardest part was not the tooling, it was getting everyone to agree on what good looks like before we shipped a single thing to customers.", likes: 12840 },
  { id: "w2", date: "2026-01-01", text: "Shipped.", likes: 0 },
  { id: "w3", date: "2025-12-31", text: "Donaudampfschifffahrtsgesellschaftskapitänsmütze is a real word and your card has to hold it. Also: <b>not bold</b> &amp; not an entity 🌱🌱🌱", likes: 1 },
];

export const worstRings = [
  { name: "Strain", value: 104, hue: "orange" },
  { name: "Recovery", value: 7, hue: "green" },
  { name: "Sleep", value: 0, hue: "indigo" },
];

/** A reading far outside the chart's range, and a series that is one point long. */
export const worstSeries = {
  spike: ["2026-11-30", "2026-12-07", "2026-12-14", "2026-12-21"].map((date, i) => ({ date, value: [66, 141.5, 12, 1284.25][i] })),
  single: [{ date: "2026-12-21", value: 52 }],
  none: [] as { date: string; value: number }[],
};

export const worstPrinciples = [
  { title: "Evaluation-driven development for agents", text: "I start every AI product from what the model can really do, measured by evals I write before anything ships. I read the traces when it fails, weigh quality against speed and cost, and build so each new model makes the product better. Then I do it again for every surface the model touches, with the team, every week, until the numbers and the customers agree." },
  { title: "Ship", text: "Weekly." },
  { title: "Qualitätssicherungsmaßnahmen", text: "Close to customers, in their language." },
];
