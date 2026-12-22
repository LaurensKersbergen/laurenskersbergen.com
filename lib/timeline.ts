import type { VividHue } from "@/kit/ui/vivid";

/**
 * The last ten years, newest first. `from` and `to` are years as decimals, with the month as
 * twelfths (January is .0, March is 2/12), the way the component places today. `to: null` is still
 * going. `href` links a row to its project. The jobs and their months follow Laurens's resume:
 * Vinla 2011 to January 2018, KPN January 2018 to January 2021, Growth Tribe January 2021 to March
 * 2022, Miro since March 2022. Side projects are not on the resume and have no exact start. Any
 * `from` before the first year draws the bar fading in from the left edge. A `role` says what he did
 * there, verb first: "-ing" for what is still going, the past tense for what is done, the same
 * pattern as the project cards' lines (content/projects/*.mdx).
 */
export interface TimelineEntry {
  name: string;
  role: string;
  /** What the bar says, in words: no dashes. */
  label: string;
  from: number;
  to: number | null;
  color: VividHue;
  href?: string;
}

export const timeline: TimelineEntry[] = [
  { name: "Side projects", role: "Building products on my own, lately Hori", label: "Since before 2018", from: 2015, to: null, color: "orange", href: "/projects/hori" },
  { name: "Miro", role: "Started in growth, now shipping core product and AI", label: "Since 2022", from: 2022 + 2 / 12, to: null, color: "yellow", href: "/projects/miro" },
  { name: "Growth Tribe", role: "Launched its first learning platform for Growth and AI", label: "2021 to 2022", from: 2021, to: 2022 + 2 / 12, color: "purple", href: "/projects/growth-tribe" },
  { name: "KPN", role: "Grew KPN.com as a founding member of the growth team", label: "2018 to 2021", from: 2018, to: 2021, color: "green", href: "/projects/kpn" },
  { name: "Vinla", role: "Founded and ran my own web agency", label: "2011 to 2018", from: 2011, to: 2018, color: "blue" },
];

/** How many years the timeline spans, this one included. */
export const TIMELINE_SPAN = 10;

/** The years along the top: the nine full years back from this one, and this one. */
export function timelineYears(now: Date) {
  const current = now.getFullYear();
  return Array.from({ length: TIMELINE_SPAN }, (_, i) => current - TIMELINE_SPAN + 1 + i);
}

/** Where `year` falls across the window of `years`, from 0 at its start to 1 at its end, clamped. */
export function position(year: number, years: number[]) {
  const start = years[0];
  const end = years[years.length - 1] + 1;
  return Math.min(1, Math.max(0, (year - start) / (end - start)));
}
