import type { Fields, Night, Workout } from "./parse";
import { deviceOf, rank } from "./sources";

/** A day on the training heatmap: its workouts, and how hard it was, 0 (rest) to 4 (all out). */
export interface Day {
  /** YYYY-MM-DD. */
  date: string;
  count: number;
  level: number;
}

/*
 * Turns the saved fields into what the health page draws, and works out its three scores. Apple
 * Health has no Strain, Recovery or Sleep score of its own, so they are computed here, in the open,
 * from the readings themselves:
 *
 * Sleep (0–100): up to 70 for how long he slept, full at 8 hours, and up to 30 for how much of it
 *   was deep or REM, full at 40%. A night without stages scores on its length alone.
 *
 * Recovery (0–100): how the day's HRV and resting heart rate compare with his own previous 30 days
 *   (at least 5 readings): 50, plus 20 for every standard deviation HRV is above usual, minus 12
 *   for every one resting heart rate is above usual. Three quarters of that, plus a quarter of
 *   last night's sleep score. HRV is compared on a log scale, as it is skewed, and only with
 *   readings of its own kind: Google Health's (RMSSD) and Apple Health's (SDNN) are different sums.
 *
 * Strain (0–100): the day's load on the heart, Banister's TRIMP: minutes × how far heart rate sat
 *   between resting and maximum (r) × 0.64 e^(1.92 r). Counted over every minute of the day, so a
 *   walk or a bike ride to work adds up too, not only workouts. Minutes count in full from r = 0.25
 *   and not at all under 0.15, so sleep and sitting still add nothing. A day without heart rate by
 *   the minute counts its workouts, each at its average. The sum is mapped onto 0–100 as
 *   100 (1 − e^(−load / 100)), so it rises fast, then flattens. Maximum heart rate is the highest any
 *   workout recorded, and at least 185. These numbers were set against Bevel's strain on 21, 22 and
 *   23 December 2026, an interval workout, a run and a day without either, and land within 5 of it.
 */

export type Point = { date: string; value: number };

export interface HealthDay {
  date: string;
  /** From Apple Health (SDNN). Left out when it's Google Health's own, sent back by the phone. */
  hrv?: number;
  /** From Google Health (RMSSD), see google.ts. */
  rmssd?: number;
  rhr?: number;
  sleep?: Night;
  workouts: Workout[];
  /** Minutes at each heart rate, from Google Health (google.ts). */
  heart?: Record<string, number>;
}

export interface Health {
  /** The latest day with any reading: what "today" means on the page. */
  asOf: string;
  /** The three scores. One without a value has no readings for today or yesterday. */
  today: { name: string; value?: number; hue: string }[];
  recovery: Point[];
  hrv: Point[];
  restingHeartRate: Point[];
  sleepHours: Point[];
  nights: { date: string; asleep: number; awake: number }[];
  stages: { name: string; minutes: number }[];
  training: Day[];
  sports: { name: string; sessions: number; hours: number; distance?: string }[];
  activities: { id: string; day: string; sport: string; detail: string; load: number }[];
  /** Low and high ticks for the three line charts. */
  ranges: { hrv: [number, number]; restingHeartRate: [number, number]; sleepHours: [number, number] };
}

const DAY = 86400000;
const shift = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
const between = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const sd = (values: number[]) => {
  const average = mean(values);
  return Math.sqrt(mean(values.map((value) => (value - average) ** 2)));
};
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const round = (value: number, digits = 1) => Math.round(value * 10 ** digits) / 10 ** digits;

/** Minutes since midnight, from "2026-12-21 08:00". */
const minuteOf = (start: string) => Number(start.slice(11, 13)) * 60 + Number(start.slice(14, 16));

/**
 * One workout for each thing that was done, by Bevel's rule: of two of the same sport that overlap
 * for at least 80% of the shorter one, only the one from the preferred source stays (sources.ts), or
 * the longest when that doesn't decide. Two devices can also name one workout differently, so
 * between devices the sport doesn't have to match.
 */
export function withoutDoubles(workouts: Workout[]): Workout[] {
  const kept: Workout[] = [];
  const best = [...workouts].sort((a, b) => rank(a.source, "workouts") - rank(b.source, "workouts") || b.minutes - a.minutes);
  for (const workout of best) {
    const from = minuteOf(workout.start);
    const device = deviceOf(workout.source);
    const double = kept.some((other) => {
      const start = minuteOf(other.start);
      const overlap = Math.min(from + workout.minutes, start + other.minutes) - Math.max(from, start);
      const otherDevice = deviceOf(other.source);
      const same = sportName(workout.name) === sportName(other.name) || Boolean(device && otherDevice && device !== otherDevice);
      return same && overlap >= 0.8 * Math.min(workout.minutes, other.minutes);
    });
    if (!double) kept.push(workout);
  }
  return workouts.filter((workout) => kept.includes(workout));
}

/** The saved fields as one record a day, oldest first. A field that doesn't parse is skipped. */
export function assemble(fields: Fields): HealthDay[] {
  const days = new Map<string, HealthDay>();
  const day = (date: string) => days.get(date) ?? days.set(date, { date, workouts: [] }).get(date)!;
  for (const [key, value] of Object.entries(fields)) {
    const [date, kind] = key.split("|");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    try {
      if (kind === "hrv" && Number(value) > 0) day(date).hrv = Number(value);
      else if (kind === "hrv-rmssd" && Number(value) > 0) day(date).rmssd = Number(value);
      else if (kind === "rhr" && Number(value) > 0) day(date).rhr = Number(value);
      else if (kind === "sleep") day(date).sleep = JSON.parse(value) as Night;
      else if (kind === "hr") day(date).heart = JSON.parse(value) as Record<string, number>;
      else if (kind === "w") day(date).workouts.push(JSON.parse(value) as Workout);
    } catch {
      /* A damaged field is one missing reading, not a broken page. */
    }
  }
  /* The phone writes Google's reading to Apple Health too, which sends it back, rounded, as if it
     were Apple's own. The same number on the same day is that echo, not a second reading. */
  for (const record of days.values()) if (record.rmssd && record.hrv && Math.abs(record.rmssd - record.hrv) < 1) delete record.hrv;
  for (const record of days.values()) record.workouts = withoutDoubles(record.workouts);
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function sleepScore(night: Night | undefined) {
  if (!night || night.asleep <= 0) return undefined;
  const length = Math.min(night.asleep / 8, 1);
  const staged = (night.deep ?? 0) + (night.rem ?? 0) + (night.core ?? 0) > 0;
  if (!staged) return Math.round(100 * length);
  const restful = Math.min(((night.deep ?? 0) + (night.rem ?? 0)) / night.asleep / 0.4, 1);
  return Math.round(70 * length + 30 * restful);
}

/** How a value sits against the readings before it, in standard deviations, or undefined. */
function zScore(value: number | undefined, before: number[], floor: number) {
  if (value === undefined || before.length < 5) return undefined;
  return clamp((value - mean(before)) / Math.max(sd(before), floor), -2.5, 2.5);
}

export function recoveryScore(days: HealthDay[], index: number) {
  const today = days[index];
  const since = shift(today.date, -30);
  const window = days.slice(0, index).filter((day) => day.date >= since);
  const against = (kind: "rmssd" | "hrv") => {
    const logged = (day: HealthDay) => (day[kind] ? Math.log(day[kind]) : undefined);
    return zScore(logged(today), window.flatMap((day) => logged(day) ?? []), 0.05);
  };
  /* Google's reading, or Apple's while Google hasn't enough nights yet to compare with. */
  const zHrv = against("rmssd") ?? against("hrv");
  if (zHrv === undefined) return undefined;
  const zRhr = zScore(today.rhr, window.flatMap((day) => (day.rhr ? [day.rhr] : [])), 1) ?? 0;
  const base = 50 + 20 * zHrv - 12 * zRhr;
  const slept = sleepScore(today.sleep);
  return Math.round(clamp(slept === undefined ? base : 0.75 * base + 0.25 * slept, 0, 100));
}

/** Banister's TRIMP for one minute, at a share of the heart rate reserve. */
const effort = (reserve: number) => reserve * 0.64 * Math.exp(1.92 * reserve);

/** TRIMP for one workout. Without a heart rate, a light 0.3 a minute. */
export function trimp(workout: Workout, rest: number, max: number) {
  if (!workout.avgHr || max <= rest) return workout.minutes * 0.3;
  return workout.minutes * effort(clamp((workout.avgHr - rest) / (max - rest), 0, 1));
}

/** TRIMP for a whole day of minutes, workouts and all. Rest doesn't count; light effort counts in part. */
export function dayTrimp(heart: Record<string, number>, rest: number, max: number) {
  if (max <= rest) return 0;
  return Object.entries(heart).reduce((sum, [bpm, minutes]) => {
    const reserve = clamp((Number(bpm) - rest) / (max - rest), 0, 1);
    return sum + minutes * effort(reserve) * clamp((reserve - 0.15) / 0.1, 0, 1);
  }, 0);
}

export const strainScore = (load: number) => Math.round(100 * (1 - Math.exp(-load / 100)));

/** Training heatmap shade for a day's load: none, easy, steady, hard, all out. */
const levelFor = (load: number, count: number) => (count === 0 ? 0 : load < 40 ? 1 : load < 80 ? 2 : load < 130 ? 3 : 4);

/** Ticks a little outside the values, on whole steps, with a whole step in the middle. */
export function bounds(points: Point[], step: number, fallback: [number, number]): [number, number] {
  if (!points.length) return fallback;
  const values = points.map((point) => point.value);
  let low = Math.floor((Math.min(...values) - step / 2) / step) * step;
  let high = Math.ceil((Math.max(...values) + step / 2) / step) * step;
  if (Math.round((high - low) / step) % 2) high += step;
  if (low < 0) [low, high] = [0, high - low];
  return [round(low, 2), round(high, 2)];
}

/*
 * Apple Health's workout types, as the page names them: shorter, and indoor and outdoor together.
 * Apple has no CrossFit or HYROX type; whichever type the watch logs them as can be renamed here.
 * The phone is set to Dutch and sends the names in Dutch, so those are here too.
 */
const sportNames: Record<string, string> = {
  "Outdoor Run": "Running",
  "Indoor Run": "Running",
  Running: "Running",
  "Outdoor Walk": "Walking",
  "Indoor Walk": "Walking",
  Walking: "Walking",
  "Outdoor Cycle": "Cycling",
  "Indoor Cycle": "Cycling",
  Cycling: "Cycling",
  "Functional Strength Training": "Strength training",
  "Traditional Strength Training": "Weightlifting",
  "High Intensity Interval Training": "HIIT",
  "Cross Training": "Cross training",
  "Pool Swim": "Swimming",
  "Open Water Swim": "Swimming",
  "Buiten Rennen": "Running",
  "Binnen Rennen": "Running",
  Rennen: "Running",
  "Buiten Wandelen": "Walking",
  "Binnen Wandelen": "Walking",
  Wandelen: "Walking",
  "Buiten Fietsen": "Cycling",
  "Binnen Fietsen": "Cycling",
  Fietsen: "Cycling",
  "Functionele Krachttraining": "Strength training",
  "Traditionele Krachttraining": "Weightlifting",
  "High Intensity Intervaltraining": "HIIT",
  Zwemmen: "Swimming",
  "Downhill Skiing": "Skiing",
  "Afdalendskiën": "Skiing",
};
export const sportName = (name: string) => sportNames[name] ?? name;

const duration = (minutes: number) => {
  const whole = Math.round(minutes);
  return whole < 60 ? `${whole}m` : `${Math.floor(whole / 60)}h ${whole % 60}m`;
};

/** "18:30" → 0.5, "07:00" → 13: hours after 6 PM, as the Nights chart measures them. */
const afterSix = (at: string) => {
  const hours = Number(at.slice(11, 13)) + Number(at.slice(14, 16)) / 60;
  return (hours < 18 ? hours + 24 : hours) - 18;
};

export function buildHealth(fields: Fields): Health | undefined {
  const days = assemble(fields);
  const withData = days.filter((day) => day.hrv || day.rmssd || day.rhr || day.sleep || day.workouts.length || day.heart);
  if (!withData.length) return undefined;
  const asOf = withData[withData.length - 1].date;
  const byDate = new Map(days.map((day) => [day.date, day]));

  const rests = days.flatMap((day) => (day.rhr ? [day.rhr] : []));
  const usualRest = rests.length ? mean(rests.slice(-30)) : 60;
  const highest = Math.max(185, ...days.flatMap((day) => day.workouts.map((workout) => workout.maxHr ?? 0)));
  const load = (day: HealthDay | undefined) => (day ? day.workouts.reduce((sum, workout) => sum + trimp(workout, day.rhr ?? usualRest, highest), 0) : 0);
  /* The minutes hold the workouts already. The larger of the two, for a workout the watch missed. */
  const strain = (day: HealthDay | undefined) => Math.max(load(day), day?.heart ? dayTrimp(day.heart, day.rhr ?? usualRest, highest) : 0);

  const recoveries = new Map<string, number>();
  days.forEach((day, i) => {
    const score = recoveryScore(days, i);
    if (score !== undefined) recoveries.set(day.date, score);
  });

  /* Today's three scores. Recovery and sleep may be a day behind: the watch reports them in the morning. */
  const latestOf = <T,>(pick: (date: string) => T | undefined) => pick(asOf) ?? pick(shift(asOf, -1));
  const today = [
    { name: "Strain", value: strainScore(strain(byDate.get(asOf))), hue: "orange" },
    { name: "Recovery", value: latestOf((date) => recoveries.get(date)), hue: "green" },
    { name: "Sleep", value: latestOf((date) => sleepScore(byDate.get(date)?.sleep)), hue: "indigo" },
  ];

  const recovery = Array.from({ length: 182 }, (_, i) => shift(asOf, i - 181)).flatMap((date) => (recoveries.has(date) ? [{ date, value: recoveries.get(date)! }] : []));

  /* Weekly averages, each week ending on a multiple of seven days before the latest. */
  const weekly = (weeks: number, pick: (day: HealthDay) => number | undefined) =>
    Array.from({ length: weeks }, (_, i) => shift(asOf, -7 * (weeks - 1 - i))).flatMap((end) => {
      const values = Array.from({ length: 7 }, (_, j) => byDate.get(shift(end, -j))).flatMap((day) => {
        const value = day && pick(day);
        return value ? [value] : [];
      });
      return values.length ? [{ date: end, value: round(mean(values)) }] : [];
    });
  /* One kind of HRV on the chart, never a line from one into the other: the one with more weeks. */
  const [apple, google] = [weekly(26, (day) => day.hrv), weekly(26, (day) => day.rmssd)];
  const hrv = google.length >= apple.length ? google : apple;
  const restingHeartRate = weekly(26, (day) => day.rhr);
  const sleepHours = weekly(52, (day) => day.sleep?.asleep);

  const nights = Array.from({ length: 30 }, (_, i) => shift(asOf, i - 29)).flatMap((date) => {
    const night = byDate.get(date)?.sleep;
    if (!night?.from || !night.to) return [];
    const asleep = afterSix(night.from);
    const awake = afterSix(night.to);
    return awake > asleep ? [{ date, asleep: round(asleep, 2), awake: round(awake, 2) }] : [];
  });

  const lastNight = latestOf((date) => byDate.get(date)?.sleep);
  const stages = lastNight && (lastNight.deep || lastNight.rem || lastNight.core)
    ? [
        { name: "Deep", minutes: Math.round((lastNight.deep ?? 0) * 60) },
        { name: "REM", minutes: Math.round((lastNight.rem ?? 0) * 60) },
        { name: "Light", minutes: Math.round((lastNight.core ?? 0) * 60) },
        { name: "Awake", minutes: Math.round((lastNight.awake ?? 0) * 60) },
      ].filter((stage) => stage.minutes > 0)
    : [];

  const training: Day[] = Array.from({ length: 364 }, (_, i) => shift(asOf, i - 363)).map((date) => {
    const day = byDate.get(date);
    const count = day?.workouts.length ?? 0;
    return { date, count, level: levelFor(load(day), count) };
  });

  const yearAgo = shift(asOf, -364);
  const workouts = days.filter((day) => day.date >= yearAgo).flatMap((day) => day.workouts.map((workout) => ({ workout, day })));
  const bySport = new Map<string, { sessions: number; minutes: number; km: number }>();
  for (const { workout } of workouts) {
    const sport = bySport.get(sportName(workout.name)) ?? { sessions: 0, minutes: 0, km: 0 };
    sport.sessions++;
    sport.minutes += workout.minutes;
    sport.km += workout.km ?? 0;
    bySport.set(sportName(workout.name), sport);
  }
  const sports = [...bySport]
    .map(([name, sport]) => {
      const hours = sport.minutes / 60;
      return { name, sessions: sport.sessions, hours: hours < 10 ? round(hours) : Math.round(hours), ...(sport.km >= 1 ? { distance: `${Math.round(sport.km).toLocaleString("en-US")} km` } : {}) };
    })
    .sort((a, b) => b.hours - a.hours || b.sessions - a.sessions)
    .slice(0, 6);

  const label = (date: string) => {
    const ago = between(date, asOf);
    if (ago === 0) return "Today";
    if (ago === 1) return "Yesterday";
    const at = new Date(`${date}T00:00:00Z`);
    return ago < 7 ? at.toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }) : at.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  };
  const activities = [...workouts]
    .sort((a, b) => b.workout.start.localeCompare(a.workout.start))
    .slice(0, 6)
    .map(({ workout, day }) => ({
      id: workout.id,
      day: label(day.date),
      sport: sportName(workout.name),
      detail: [duration(workout.minutes), workout.km ? `${round(workout.km)} km` : "", workout.avgHr ? `${workout.avgHr} bpm` : ""].filter(Boolean).join(" · "),
      load: Math.round(trimp(workout, day.rhr ?? usualRest, highest)),
    }));

  return {
    asOf,
    today,
    recovery,
    hrv,
    restingHeartRate,
    sleepHours,
    nights,
    stages,
    training,
    sports,
    activities,
    ranges: {
      hrv: bounds(hrv, 5, [40, 80]),
      restingHeartRate: bounds(restingHeartRate, 2, [46, 58]),
      sleepHours: bounds(sleepHours, 1, [6, 9]),
    },
  };
}
