import { getProjects } from "@/lib/projects";
import { timeline } from "@/lib/timeline";

export interface Product {
  name: string;
  /** What it does, in a line. */
  line: string;
  /** Its page here, when it has one. */
  href?: string;
  color: string;
}

/* A project card's line says what he did there; a row here says what the product does. */
const pitch: Record<string, string> = { hori: "Plan your vegetable garden in 3D" };

/* Products he made that have no page here yet, so their rows don't link anywhere. */
const more = [
  { name: "Olna", line: "A lifelong health memory you own, for any wearable or AI agent" },
  { name: "Soundbite", line: "A memory of the podcasts you heard, for your AI agents" },
  { name: "Workmates", line: "Share your workouts and see each other show up" },
  { name: "Fitical", line: "Healthy snacks, delivered to your door" },
];

/** The products Laurens made himself, for the homepage's list and its text version (lib/markdown.ts). */
export function getProducts(projects = getProjects()): Product[] {
  const color = timeline.find((entry) => entry.name === "Side projects")?.color ?? "slate";
  return [
    ...projects
      .filter((project) => project.kind === "product")
      .map((project) => ({ name: project.title, line: pitch[project.slug] ?? project.tagline, href: `/projects/${project.slug}`, color })),
    ...more.map((product) => ({ ...product, color })),
  ];
}
