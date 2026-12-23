import { command, upstash } from "@/lib/upstash";
import type { Fields } from "./parse";
import { readFields, saveFields } from "./store";

/*
 * Two readings straight from the Google Health API: heart rate variability, because Google Health's
 * iPhone app doesn't pass it on to Apple Health, where the rest of the page comes from, and heart
 * rate minute by minute, for the strain of a day outside its workouts (model.ts).
 *
 * Google measures it as RMSSD and Apple as SDNN: both in milliseconds, but different sums over the
 * same heartbeats, so the numbers can't be compared. Google's are saved under a field of their own
 * ("2026-12-21|hrv-rmssd") and scored only against each other (model.ts).
 *
 * Connected once at /api/health/google. After that, Health Auto Export's posts set off a sync
 * (syncSoon), as does the phone's own shortcut (app/api/health/hrv), so nothing needs a schedule.
 */

const SCOPE = "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API = "https://health.googleapis.com/v4/users/me";
/** Google's own devices only: Google Health also reads HRV back from Apple Health. */
const DEVICES = "users/me/dataSourceFamilies/google-wearables";

/* The refresh token. It is of no use without the client secret, which is only in Vercel. */
const TOKEN_KEY = "health:google";
const RECENT_KEY = "health:google-synced";
/** Set once the past two weeks of heart rate are in; from then on a sync reads only the latest days. */
const HEART_KEY = "health:google-heart";
/** The last day the phone has written to Apple Health. */
const LOGGED_KEY = "health:hrv-logged";

export const RMSSD = "hrv-rmssd";
/** "2026-12-21|hr" → {"64":12,"65":9}: how many minutes of the day were spent at each heart rate. */
export const HEART = "hr";
/** Slower minutes aren't kept: they are sleep and sitting still, which add nothing to strain. */
const LOWEST_BPM = 60;
/** Google gives moments in UTC; the days on the page are Dutch ones. */
const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit" });

export function googleClient() {
  const id = process.env.GOOGLE_HEALTH_CLIENT_ID?.trim();
  const secret = process.env.GOOGLE_HEALTH_CLIENT_SECRET?.trim();
  return id && secret && upstash() ? { id, secret } : undefined;
}

export function consentUrl(clientId: string, redirectUri: string, state: string) {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  /* offline and consent together make Google hand out a refresh token, every time. */
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope: SCOPE,
    state,
  }).toString();
  return url.toString();
}

async function requestToken(params: Record<string, string>) {
  const client = googleClient();
  if (!client) throw new Error("Google Health isn't set up on this deployment");
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({ client_id: client.id, client_secret: client.secret, ...params }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const body = (await response.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; error?: string };
  if (!response.ok || !body.access_token) {
    throw new Error(
      body.error === "invalid_grant"
        ? "Google no longer accepts the saved access: connect again at /api/health/google"
        : `Google refused the sign-in: ${body.error ?? response.status}`,
    );
  }
  return { access: body.access_token, refresh: body.refresh_token };
}

/** Swaps the code Google sent back for lasting access, and keeps that. */
export async function connect(code: string, redirectUri: string) {
  const { refresh } = await requestToken({ grant_type: "authorization_code", code, redirect_uri: redirectUri });
  if (!refresh) throw new Error("Google gave no lasting access: connect again");
  await command(["SET", TOKEN_KEY, refresh]);
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** Google's { year, month, day }, or a plain "2026-12-21". */
function isoDate(value: unknown) {
  if (typeof value === "string") return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
  if (!isObject(value) || !value.year || !value.month || !value.day) return undefined;
  return [String(value.year).padStart(4, "0"), String(value.month).padStart(2, "0"), String(value.day).padStart(2, "0")].join("-");
}

/** The answer of daily-heart-rate-variability as fields to save, one a day. */
export function parseDailyHrv(body: unknown): Fields {
  const fields: Fields = {};
  const points = isObject(body) && Array.isArray(body.dataPoints) ? body.dataPoints : [];
  for (const point of points) {
    const daily = isObject(point) ? point.dailyHeartRateVariability : undefined;
    if (!isObject(daily)) continue;
    const date = isoDate(daily.date);
    const ms = Number(daily.averageHeartRateVariabilityMilliseconds);
    if (!date || !(ms > 0)) continue;
    fields[`${date}|${RMSSD}`] = String(Math.round(ms * 10) / 10);
  }
  return fields;
}

/** Heart rate a minute as fields to save, one a day, leaving out days before `from`. */
export function parseHeartRate(points: unknown[], from: string): Fields {
  const days: Record<string, Record<string, number>> = {};
  for (const point of points) {
    if (!isObject(point) || !isObject(point.heartRate)) continue;
    const at = new Date(String(point.startTime));
    const bpm = Math.round(Number(point.heartRate.beatsPerMinuteAvg));
    if (Number.isNaN(at.getTime()) || !(bpm >= LOWEST_BPM)) continue;
    const date = localDate.format(at);
    if (date < from) continue;
    const day = (days[date] ??= {});
    day[bpm] = (day[bpm] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(days).map(([date, day]) => [`${date}|${HEART}`, JSON.stringify(day)]));
}

/** Reads heart rate of today and the `days` before it, whole days only, so saving can overwrite. */
async function syncHeartRate(access: string, days: number) {
  const now = new Date();
  const from = new Date(now.getTime() - days * 86400000).toISOString().slice(0, 10);
  /* Midnight here is an hour or two before midnight UTC, so start a little early and drop the rest. */
  const startTime = new Date(Date.parse(`${from}T00:00:00Z`) - 3 * 3600000).toISOString();
  const points: unknown[] = [];
  let pageToken: string | undefined;
  do {
    const response = await fetch(`${API}/dataTypes/heart-rate/dataPoints:rollUp`, {
      method: "POST",
      headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json" },
      body: JSON.stringify({ range: { startTime, endTime: now.toISOString() }, windowSize: "60s", pageSize: 10000, dataSourceFamily: DEVICES, pageToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const body = (await response.json().catch(() => ({}))) as { rollupDataPoints?: unknown[]; nextPageToken?: string; error?: { message?: string } };
    if (!response.ok) throw new Error(`Google Health answered ${response.status} for heart rate: ${body.error?.message ?? "no reason given"}`);
    points.push(...(body.rollupDataPoints ?? []));
    pageToken = body.nextPageToken;
  } while (pageToken);
  await saveFields(parseHeartRate(points, from));
}

/** Reads the latest `days` readings from Google and saves them. Undefined when not connected. */
export async function sync(days = 30) {
  if (!googleClient()) return undefined;
  const refresh = (await command(["GET", TOKEN_KEY])) as string | null;
  if (!refresh) return undefined;
  const { access } = await requestToken({ grant_type: "refresh_token", refresh_token: refresh });

  /* Newest first, so a page of this size is the latest readings and no date filter is needed. */
  const query = new URLSearchParams({ pageSize: String(days), dataSourceFamily: DEVICES });
  const response = await fetch(`${API}/dataTypes/daily-heart-rate-variability/dataPoints?${query}`, {
    headers: { Authorization: `Bearer ${access}` },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const body = (await response.json().catch(() => ({}))) as { error?: { status?: string; message?: string } };
  if (!response.ok) throw new Error(`Google Health answered ${response.status}: ${body.error?.message ?? body.error?.status ?? "no reason given"}`);

  const fields = parseDailyHrv(body);
  await saveFields(fields);

  /* On its own, so trouble here never holds up the HRV. Google allows 14 days at a time. */
  try {
    const caughtUp = await command(["GET", HEART_KEY]);
    await syncHeartRate(access, caughtUp ? 2 : 12);
    if (!caughtUp) await command(["SET", HEART_KEY, "1"]);
  } catch (error) {
    console.error("Google Health heart rate sync failed:", error);
  }
  return Object.keys(fields).length;
}

/** A sync at most once every half hour, for posts that arrive in batches. Never throws. */
export async function syncSoon() {
  try {
    if (!googleClient()) return 0;
    if ((await command(["SET", RECENT_KEY, "1", "NX", "EX", 1800])) !== "OK") return 0;
    return (await sync()) ?? 0;
  } catch (error) {
    console.error("Google Health sync failed:", error);
    return 0;
  }
}

export interface Reading {
  /** "YYYY-MM-DD HH:mm". Google gives a night's average only a date, so it's put at 6 in the morning. */
  date: string;
  ms: number;
}

/**
 * The readings Apple Health doesn't have yet, oldest first: after the last day written, from the
 * past 30 days, and only days without an HRV of Apple Health's own.
 */
export function unlogged(fields: Fields, logged: string | null, today: string): Reading[] {
  const since = new Date(Date.parse(`${today}T00:00:00Z`) - 30 * 86400000).toISOString().slice(0, 10);
  return Object.entries(fields)
    .flatMap(([key, value]) => {
      const [date, kind] = key.split("|");
      const wanted = kind === RMSSD && date >= since && date > (logged ?? "") && !fields[`${date}|hrv`];
      return wanted ? [{ date: `${date} 06:00`, ms: Math.round(Number(value)) }] : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function readingsToLog() {
  const [fields, logged] = await Promise.all([readFields({ fresh: true }), command(["GET", LOGGED_KEY])]);
  return unlogged(fields, logged as string | null, new Date().toISOString().slice(0, 10));
}

export const markLogged = (through: string) => command(["SET", LOGGED_KEY, through]);
