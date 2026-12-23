/*
 * Reads what Health Auto Export (the iOS app) posts from Apple Health, and keeps only what the
 * health page draws: daily HRV and resting heart rate, each night's sleep, and every workout.
 *
 * The result is a flat set of fields, one per day and measure ("2026-12-21|hrv" → "64.2", or
 * "2026-12-21|w|<id>" → a workout as JSON). Saving those fields overwrites the same day's old
 * value and leaves every other field alone, so a re-sent day replaces itself, batches can arrive
 * in any order, and nothing has to be read before it is written.
 *
 * Dates keep the phone's own clock: "2026-12-21 07:04:00 +0100" is the 21st at 07:04 wherever the
 * server runs, which is what a night or a workout means to the person who had it.
 */

import { rank } from "./sources";

type Raw = Record<string, unknown>;

export interface Night {
  /** Hours asleep, every stage together. */
  asleep: number;
  deep?: number;
  rem?: number;
  /** Core sleep, which the page calls Light. */
  core?: number;
  awake?: number;
  /** "YYYY-MM-DD HH:mm", on the phone's clock. */
  from?: string;
  to?: string;
}

export interface Workout {
  id: string;
  name: string;
  /** "YYYY-MM-DD HH:mm", on the phone's clock. */
  start: string;
  minutes: number;
  avgHr?: number;
  maxHr?: number;
  km?: number;
  /** The app or device that recorded it, see sources.ts. */
  source?: string;
}

export type Fields = Record<string, string>;

const isObject = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
const list = (value: unknown): Raw[] => (Array.isArray(value) ? value.filter(isObject) : []);
const round = (value: number, digits = 1) => Math.round(value * 10 ** digits) / 10 ** digits;

/** A number, or a { qty } object holding one; anything else is missing. */
function num(value: unknown): number | undefined {
  if (isObject(value)) return num(value.qty);
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

/** "2026-12-21 07:04:00 +0100" (or ISO) → "2026-12-21 07:04", the phone's own clock. */
export function clock(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(value);
  return match ? `${match[1]} ${match[2]}` : /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value} 00:00` : undefined;
}

/** The instant a date string names, for working out how long something lasted. */
function instant(value: unknown): number | undefined {
  if (typeof value !== "string") return undefined;
  const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)(?:\s*([+-]\d{2}):?(\d{2})|Z)?$/.exec(value.trim());
  if (!match) return undefined;
  const offset = match[3] ? `${match[3]}:${match[4]}` : "Z";
  const time = Date.parse(`${match[1]}T${match[2].length === 5 ? `${match[2]}:00` : match[2]}${offset}`);
  return Number.isNaN(time) ? undefined : time;
}

export const nextDay = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);

/** A night belongs to the morning it ends on; sleep that ends after 18:00 counts towards tomorrow. */
const nightOf = (end: string) => (Number(end.slice(11, 13)) >= 18 ? nextDay(end.slice(0, 10)) : end.slice(0, 10));

function hours(value: number | undefined, units: unknown) {
  if (value === undefined) return undefined;
  return units === "min" ? value / 60 : units === "s" || units === "sec" ? value / 3600 : value;
}

function kilometres(value: unknown) {
  const qty = num(value);
  if (qty === undefined) return undefined;
  const units = isObject(value) ? value.units : "km";
  return units === "mi" ? qty * 1.609344 : units === "m" ? qty / 1000 : units === "yd" ? qty * 0.0009144 : qty;
}

/** Only each day's readings from the best source it has (sources.ts), so two devices never mix. */
function preferred(items: Raw[], dayOf: (item: Raw) => string | undefined) {
  const place = (item: Raw) => rank(typeof item.source === "string" ? item.source : undefined, "days");
  const best = new Map<string, number>();
  for (const item of items) {
    const day = dayOf(item);
    if (day) best.set(day, Math.min(best.get(day) ?? Infinity, place(item)));
  }
  return items.filter((item) => place(item) === best.get(dayOf(item) ?? ""));
}

/** One value a day for a metric, the average of its readings that day. */
function daily(metric: Raw, pick: (item: Raw) => number | undefined) {
  const days = new Map<string, number[]>();
  for (const item of preferred(list(metric.data).filter((reading) => (pick(reading) ?? 0) > 0), (reading) => clock(reading.date)?.slice(0, 10))) {
    const at = clock(item.date);
    const value = pick(item);
    if (!at || value === undefined || value <= 0) continue;
    const day = at.slice(0, 10);
    days.set(day, [...(days.get(day) ?? []), value]);
  }
  return [...days].map(([day, values]) => [day, round(values.reduce((sum, value) => sum + value, 0) / values.length)] as const);
}

function sleep(metric: Raw): [string, Night][] {
  const nights = new Map<string, Night>();
  const add = (day: string, part: Partial<Night>) => {
    const night = nights.get(day) ?? { asleep: 0 };
    for (const key of ["asleep", "deep", "rem", "core", "awake"] as const) {
      if (part[key] !== undefined) night[key] = (night[key] ?? 0) + part[key];
    }
    if (part.from && (!night.from || part.from < night.from)) night.from = part.from;
    if (part.to && (!night.to || part.to > night.to)) night.to = part.to;
    nights.set(day, night);
  };

  const nightAt = (item: Raw) => {
    const to = clock(item.endDate ?? item.end ?? item.sleepEnd ?? item.inBedEnd);
    return to ? nightOf(to) : clock(item.date)?.slice(0, 10);
  };
  for (const item of preferred(list(metric.data), nightAt)) {
    if (typeof item.value === "string") {
      /* One stage at a time, as Apple Health records it: add each to the night it ends. */
      const from = clock(item.startDate ?? item.start);
      const to = clock(item.endDate ?? item.end);
      if (!from || !to) continue;
      const start = instant(item.startDate ?? item.start);
      const end = instant(item.endDate ?? item.end);
      const length = hours(num(item.qty), metric.units) ?? (start !== undefined && end !== undefined ? (end - start) / 3600000 : undefined);
      if (!length || length <= 0) continue;
      const stage = item.value.toLowerCase();
      if (stage === "in bed") continue;
      if (stage === "awake") {
        add(nightOf(to), { awake: length });
        continue;
      }
      const kind = stage === "deep" ? "deep" : stage === "rem" ? "rem" : stage === "core" ? "core" : undefined;
      add(nightOf(to), { asleep: length, ...(kind ? { [kind]: length } : {}), from, to });
    } else {
      /* A whole night, already summed by the app. */
      const unit = (value: unknown) => hours(num(value), metric.units);
      const deep = unit(item.deep);
      const rem = unit(item.rem);
      const core = unit(item.core);
      const total = unit(item.totalSleep) ?? (unit(item.asleep) ?? 0) + (deep ?? 0) + (rem ?? 0) + (core ?? 0);
      const from = clock(item.sleepStart ?? item.inBedStart);
      const to = clock(item.sleepEnd ?? item.inBedEnd);
      const day = to ? nightOf(to) : clock(item.date)?.slice(0, 10);
      if (!day || !total || total <= 0) continue;
      add(day, { asleep: total, deep, rem, core, awake: unit(item.awake), from, to });
    }
  }

  return [...nights].map(([day, night]) => {
    const rounded: Night = { asleep: round(night.asleep, 2) };
    for (const key of ["deep", "rem", "core", "awake"] as const) if (night[key] !== undefined) rounded[key] = round(night[key], 2);
    if (night.from) rounded.from = night.from;
    if (night.to) rounded.to = night.to;
    return [day, rounded];
  });
}

/** Version 2 workouts carry { qty, units } objects and an id; version 1 had neither. Both are read. */
function workout(item: Raw): Workout | undefined {
  const name = typeof item.name === "string" ? item.name.trim() : "";
  const start = clock(item.start);
  if (!name || !start) return undefined;
  const begin = instant(item.start);
  const end = instant(item.end);
  const seconds = num(item.duration) ?? (begin !== undefined && end !== undefined ? (end - begin) / 1000 : undefined);
  if (!seconds || seconds <= 0) return undefined;

  const rate = isObject(item.heartRate) ? item.heartRate : {};
  const samples = list(item.heartRateData);
  const sampled = (key: "Avg" | "Max") => {
    const values = samples.map((sample) => num(sample[key] ?? sample.qty)).filter((value): value is number => value !== undefined);
    if (!values.length) return undefined;
    return key === "Max" ? Math.max(...values) : values.reduce((sum, value) => sum + value, 0) / values.length;
  };
  const avgHr = num(item.avgHeartRate) ?? num(rate.avg) ?? sampled("Avg");
  const maxHr = num(item.maxHeartRate) ?? num(rate.max) ?? sampled("Max");
  const km = kilometres(item.distance);
  const from = isObject(item.source) ? [item.source.name, item.source.identifier] : [item.source];
  const source = from.filter((part) => typeof part === "string" && part).join(" ");

  return {
    id: typeof item.id === "string" && item.id ? item.id : `${name}-${start}`,
    name,
    start,
    minutes: round(seconds / 60),
    ...(avgHr ? { avgHr: Math.round(avgHr) } : {}),
    ...(maxHr ? { maxHr: Math.round(maxHr) } : {}),
    ...(km && km > 0.05 ? { km: round(km, 2) } : {}),
    ...(source ? { source } : {}),
  };
}

export interface Parsed {
  fields: Fields;
  counts: { hrv: number; restingHeartRate: number; nights: number; workouts: number };
}

/** Health Auto Export's JSON, with or without its { data } wrapper, as fields to save. */
export function parseExport(body: unknown): Parsed {
  const root = isObject(body) && isObject(body.data) ? body.data : isObject(body) ? body : {};
  const fields: Fields = {};
  const counts = { hrv: 0, restingHeartRate: 0, nights: 0, workouts: 0 };

  for (const metric of list(root.metrics)) {
    if (metric.name === "heart_rate_variability") {
      for (const [day, value] of daily(metric, (item) => num(item.qty))) {
        fields[`${day}|hrv`] = String(value);
        counts.hrv++;
      }
    } else if (metric.name === "resting_heart_rate") {
      for (const [day, value] of daily(metric, (item) => num(item.qty) ?? num(item.Avg))) {
        fields[`${day}|rhr`] = String(value);
        counts.restingHeartRate++;
      }
    } else if (metric.name === "sleep_analysis") {
      for (const [day, night] of sleep(metric)) {
        fields[`${day}|sleep`] = JSON.stringify(night);
        counts.nights++;
      }
    }
  }

  for (const item of list(root.workouts)) {
    const found = workout(item);
    if (!found) continue;
    fields[`${found.start.slice(0, 10)}|w|${found.id}`] = JSON.stringify(found);
    counts.workouts++;
  }

  return { fields, counts };
}
