import type { Day } from "@/lib/github";

/*
 * Made-up numbers and posts for development and previews, so the pages can be judged as layouts
 * where nothing real is connected. Nothing here is true: the real figures come from lib/health and the
 * real posts from lib/tweets.ts, and the live site never falls back on these. The same seed gives
 * the same numbers on every build.
 */

/** A small seeded random-number source (mulberry32): the same sequence every time. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TODAY = "2026-12-21";
const dayBefore = (n: number) => new Date(Date.parse(`${TODAY}T00:00:00Z`) - n * 86400000).toISOString().slice(0, 10);
/** The last `n` dates, oldest first, ending today. */
const lastDays = (n: number) => Array.from({ length: n }, (_, i) => dayBefore(n - 1 - i));

export const sampleDate = TODAY;

/** Today as the three scores health apps such as Bevel and Whoop lead with, each out of 100:
    how hard the day was on the body, how ready it is, and how well it slept. */
export const today = [
  { name: "Strain", value: 64, hue: "orange" },
  { name: "Recovery", value: 78, hue: "green" },
  { name: "Sleep", value: 86, hue: "indigo" },
] as const;

/** Half a year of daily recovery, 0 to 100. */
export const recovery = (() => {
  const random = seeded(7);
  let value = 70;
  return lastDays(182).map((date) => {
    value = Math.max(18, Math.min(98, value + (random() - 0.5) * 34 + (70 - value) * 0.25));
    return { date, value: Math.round(value) };
  });
})();

/** A weekly series that wanders around `base`, for the small line charts. */
function weekly(seed: number, base: number, spread: number, weeks = 26) {
  const random = seeded(seed);
  let value = base;
  return lastDays(weeks * 7)
    .filter((_, i) => i % 7 === 6)
    .map((date) => {
      value = value + (random() - 0.5) * spread + (base - value) * 0.3;
      return { date, value: Math.round(value * 10) / 10 };
    });
}

export const hrv = weekly(11, 66, 14);
export const restingHeartRate = weekly(13, 52, 4);
/** Hours asleep a night, averaged a week, over a year. */
export const sleepHours = weekly(17, 7.6, 0.9, 52);

/** Thirty nights: when he fell asleep and woke, as hours after 18:00. */
export const nights = (() => {
  const random = seeded(23);
  return lastDays(30).map((date) => {
    const asleep = 4.6 + random() * 1.6;
    return { date, asleep, awake: asleep + 7 + random() * 1.5 };
  });
})();

/** Last night's stages, in minutes. */
export const stages = [
  { name: "Deep", minutes: 96 },
  { name: "REM", minutes: 118 },
  { name: "Light", minutes: 248 },
  { name: "Awake", minutes: 31 },
];

/** A year of training days: how hard each day was, 0 (rest) to 4 (all out). */
export const training: Day[] = (() => {
  const random = seeded(31);
  return lastDays(364).map((date) => {
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const roll = random();
    const rest = weekday === 0 ? 0.7 : weekday === 4 ? 0.45 : 0.18;
    const level = roll < rest ? 0 : roll < 0.45 ? 1 : roll < 0.7 ? 2 : roll < 0.9 ? 3 : 4;
    return { date, level, count: level === 0 ? 0 : level > 2 && random() > 0.6 ? 2 : 1 };
  });
})();

export const sports = [
  { name: "CrossFit", sessions: 142, hours: 151 },
  { name: "Running", sessions: 68, hours: 61, distance: "574 km" },
  { name: "HYROX", sessions: 31, hours: 38 },
  { name: "Weightlifting", sessions: 44, hours: 36 },
  { name: "Cycling", sessions: 22, hours: 29 },
  { name: "Walking", sessions: 96, hours: 74 },
];

export const activities = [
  { day: "Yesterday", sport: "CrossFit", detail: "58m · 141 bpm", load: 14.2 },
  { day: "Saturday", sport: "HYROX", detail: "1h 12m · 8 km run · 156 bpm", load: 18.6 },
  { day: "Friday", sport: "Weightlifting", detail: "47m · 104 bpm", load: 9.8 },
  { day: "Wednesday", sport: "Running", detail: "42m · 8.1 km · 148 bpm", load: 13.4 },
  { day: "Tuesday", sport: "CrossFit", detail: "1h 2m · 139 bpm", load: 14.9 },
  { day: "Monday", sport: "Cycling", detail: "35m · 12 km · 118 bpm", load: 6.3 },
];

/** Placeholder posts, newest first, written only to fill the layout. */
export const tweets = [
  { id: "s1", date: "2026-12-19", text: "Evals first, prompt second. If you can't say what good looks like before you ship, you won't know when a new model made it better.", likes: 212 },
  { id: "s2", date: "2026-12-16", text: "Built a working prototype over the weekend with Claude Code. The spec I would have written got replaced by something the team could click.", likes: 148 },
  { id: "s3", date: "2026-12-12", text: "A table is a great interface for an agent: rows are tasks, columns are state, and every edit is easy to review.", likes: 96 },
  { id: "s4", date: "2026-12-05", text: "Growth taught me one thing that still holds in AI products: judge a feature by who comes back, not by who tried it once.", likes: 131 },
  { id: "s5", date: "2026-11-28", text: "Hori now tells me what to sow each week. My vegetable garden has a better roadmap than some products I've worked on.", likes: 74 },
  { id: "s6", date: "2026-11-20", text: "Reading traces is the new reading support tickets. It's slow, it's humbling, and it's where the product actually improves.", likes: 88 },
  { id: "s7", date: "2026-11-11", text: "HYROX on Sunday, planning on Monday. Both go better when you've paced the first half.", likes: 42 },
  { id: "s8", date: "2026-10-30", text: "The best ideas reach engineering already tested. A prototype in days beats a deck in weeks.", likes: 57 },
];
