import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as ingest } from "@/app/api/health/route";
import { GET as callback } from "@/app/api/health/google/callback/route";
import { GET as page, POST as start } from "@/app/api/health/google/route";
import { GET as toLog, POST as logged } from "@/app/api/health/hrv/route";
import { makeState, validState } from "./auth";
import { parseDailyHrv, parseHeartRate, unlogged } from "./google";
import { buildHealth, dayTrimp, recoveryScore, withoutDoubles } from "./model";

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));

const point = (day: number, ms: number) => ({
  dailyHeartRateVariability: { date: { year: 2026, month: 12, day }, averageHeartRateVariabilityMilliseconds: ms, nonRemHeartRateBeatsPerMinute: "52" },
});

/* The database and Google, both in memory: enough of each to follow one reading the whole way. */
let hash: Record<string, string>;
let keys: Record<string, string>;
let google: { points: unknown[]; heart: unknown[][]; heartFails?: boolean; ranges: { startTime: string; endTime: string }[]; tokenError?: string; asked: string[] };

function redis([name, key, ...rest]: string[]) {
  if (name === "HSET") for (let i = 0; i < rest.length; i += 2) hash[rest[i]] = rest[i + 1];
  if (name === "HKEYS") return Object.keys(hash);
  if (name === "HDEL") for (const field of rest) delete hash[field];
  if (name === "GET") return keys[key] ?? null;
  if (name === "SET") {
    if (rest.includes("NX") && keys[key]) return null;
    keys[key] = rest[0];
    return "OK";
  }
  return 0;
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-22T09:00:00Z") });
  vi.spyOn(console, "error").mockImplementation(() => {});
  hash = {};
  keys = {};
  google = { points: [point(21, 41.26), point(20, 38)], heart: [[]], ranges: [], asked: [] };
  vi.stubEnv("HEALTH_INGEST_TOKEN", "test-token");
  vi.stubEnv("GOOGLE_HEALTH_CLIENT_ID", "test-client");
  vi.stubEnv("GOOGLE_HEALTH_CLIENT_SECRET", "test-secret");
  vi.stubEnv("KV_REST_API_URL", "https://redis.test");
  vi.stubEnv("KV_REST_API_TOKEN", "redis-token");
  vi.stubGlobal("fetch", async (input: string, init: RequestInit = {}) => {
    const url = String(input);
    if (url === "https://redis.test") return Response.json({ result: redis((JSON.parse(String(init.body)) as unknown[]).map(String)) });
    if (url.startsWith("https://redis.test/hgetall")) return Response.json({ result: Object.entries(hash).flat() });
    if (url.endsWith("heart-rate/dataPoints:rollUp")) {
      if (google.heartFails) return Response.json({ error: { message: "down" } }, { status: 500 });
      const { range, pageToken } = JSON.parse(String(init.body)) as { range: { startTime: string; endTime: string }; pageToken?: string };
      if (!pageToken) google.ranges.push(range);
      const page = Number(pageToken ?? 0);
      return Response.json({ rollupDataPoints: google.heart[page], ...(google.heart[page + 1] ? { nextPageToken: String(page + 1) } : {}) });
    }
    google.asked.push(url);
    if (url === "https://oauth2.googleapis.com/token") {
      if (google.tokenError) return Response.json({ error: google.tokenError }, { status: 400 });
      const first = String(init.body).includes("authorization_code");
      return Response.json({ access_token: "access", ...(first ? { refresh_token: "refresh" } : {}) });
    }
    return Response.json({ dataPoints: google.points });
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const site = "https://www.laurenskersbergen.com/api/health";
const withToken = { Authorization: "Bearer test-token" };
const post = (path: string, body: unknown, headers: HeadersInit = withToken) => new Request(site + path, { method: "POST", headers, body: JSON.stringify(body) });
const form = (token: string) => new Request(`${site}/google`, { method: "POST", body: new URLSearchParams({ token }) });

describe("connecting Google Health", () => {
  it("only goes to Google for someone with the token", async () => {
    expect((await start(form("wrong"))).status).toBe(401);
    const response = await start(form("test-token"));
    expect(response.status).toBe(303);
    const to = new URL(response.headers.get("location")!);
    expect(to.origin).toBe("https://accounts.google.com");
    expect(to.searchParams.get("access_type")).toBe("offline");
    expect(to.searchParams.get("redirect_uri")).toBe(`${site}/google/callback`);
    expect(to.toString()).not.toContain("test-token");
  });

  it("keeps the access and reads the past, but not for a visit that began elsewhere", async () => {
    expect((await callback(new Request(`${site}/google/callback?code=abc&state=made.up.state`))).status).toBe(400);
    expect(keys["health:google"]).toBeUndefined();

    const state = makeState("test-token");
    const response = await callback(new Request(`${site}/google/callback?code=abc&state=${state}`));
    expect(await response.text()).toContain("Read 2 days");
    expect(keys["health:google"]).toBe("refresh");
    expect(hash["2026-12-21|hrv-rmssd"]).toBe("41.3");
    expect(google.asked.at(-1)).toContain("google-wearables");
  });

  it("lets a state live ten minutes, and only with its own signature", () => {
    const state = makeState("test-token", 0);
    expect(validState(state, "test-token", 9 * 60000)).toBe(true);
    expect(validState(state, "test-token", 11 * 60000)).toBe(false);
    expect(validState(state, "other", 0)).toBe(false);
    expect(validState(state.replace(/^\d+/, "99999999999999"), "test-token", 0)).toBe(false);
    expect(validState(null, "test-token")).toBe(false);
  });

  it("says so when it isn't set up", async () => {
    vi.stubEnv("GOOGLE_HEALTH_CLIENT_SECRET", "");
    expect(page().status).toBe(503);
    expect((await toLog(new Request(`${site}/hrv`, { headers: withToken }))).status).toBe(503);
  });
});

describe("HRV on its way to Apple Health", () => {
  const read = async () => (await toLog(new Request(`${site}/hrv`, { headers: withToken }))).json();

  it("needs the token, and a connection", async () => {
    expect((await toLog(new Request(`${site}/hrv`))).status).toBe(401);
    expect((await toLog(new Request(`${site}/hrv`, { headers: withToken }))).status).toBe(409);
  });

  it("gives each reading until the phone says it's written", async () => {
    keys["health:google"] = "refresh";
    const first = { readings: [{ date: "2026-12-20 06:00", ms: 38 }, { date: "2026-12-21 06:00", ms: 41 }], through: "2026-12-21" };
    expect(await read()).toEqual(first);
    expect(await read()).toEqual(first);
    expect(await (await logged(post("/hrv", { through: "2026-12-21" }))).json()).toEqual({ logged: "2026-12-21" });
    expect(await read()).toEqual({ readings: [], through: "" });
    expect((await logged(post("/hrv", { through: "" }))).status).toBe(200);
    google.points.unshift(point(22, 45));
    expect(await read()).toEqual({ readings: [{ date: "2026-12-22 06:00", ms: 45 }], through: "2026-12-22" });
    expect((await logged(post("/hrv", { through: "soon" }))).status).toBe(400);
  });

  it("leaves out days Apple Health has, and days long past", () => {
    const fields = { "2026-12-21|hrv-rmssd": "41", "2026-12-20|hrv-rmssd": "38", "2026-12-20|hrv": "60", "2026-10-01|hrv-rmssd": "39" };
    expect(unlogged(fields, null, "2026-12-22")).toEqual([{ date: "2026-12-21 06:00", ms: 41 }]);
  });

  it("says how to fix access that ended", async () => {
    keys["health:google"] = "refresh";
    google.tokenError = "invalid_grant";
    const response = await toLog(new Request(`${site}/hrv`, { headers: withToken }));
    expect(response.status).toBe(502);
    expect((await response.json()).error).toContain("connect again");
  });
});

describe("the phone's posts", () => {
  const body = { data: { metrics: [{ name: "resting_heart_rate", data: [{ qty: 51, date: "2026-12-22 00:00:00 +0100" }] }] } };

  it("bring Google's reading along, once per batch", async () => {
    keys["health:google"] = "refresh";
    await ingest(post("", body));
    await ingest(post("", body));
    expect(hash).toMatchObject({ "2026-12-22|rhr": "51", "2026-12-21|hrv-rmssd": "41.3" });
    expect(google.asked).toHaveLength(2);
  });

  it("are saved all the same when Google is down", async () => {
    keys["health:google"] = "refresh";
    google.tokenError = "server_error";
    expect((await ingest(post("", body))).status).toBe(200);
    expect(hash["2026-12-22|rhr"]).toBe("51");
  });
});

describe("strain through the day", () => {
  const minute = (at: string, bpm: number) => ({ startTime: at, heartRate: { beatsPerMinuteAvg: bpm } });
  const strain = (fields: Record<string, string>) => buildHealth(fields)!.today.find((ring) => ring.name === "Strain")!.value!;
  const rest = { "2026-12-22|rhr": "52" };
  const heart = (minutes: Record<string, number>) => ({ ...rest, "2026-12-22|hr": JSON.stringify(minutes) });
  const workout = (minutes: number, avgHr: number) => ({ "2026-12-22|w|a": JSON.stringify({ id: "a", name: "HIIT", start: "2026-12-22 08:00", minutes, avgHr }) });

  it("counts minutes on the Dutch day they fell on", () => {
    const points = [minute("2026-12-20T22:59:00Z", 90), minute("2026-12-20T23:00:00Z", 90.4), minute("2026-12-21T12:00:00Z", 90), minute("2026-12-21T12:01:00Z", 55), { startTime: "2026-12-21T12:02:00Z" }, {}];
    expect(parseHeartRate(points, "2026-12-21")).toEqual({ "2026-12-21|hr": '{"90":2}' });
  });

  it("reads two weeks once, every page of it, and then only the latest days", async () => {
    keys["health:google"] = "refresh";
    google.heart = [[minute("2026-12-22T08:00:00Z", 100)], [minute("2026-12-22T08:01:00Z", 100)]];
    const body = { data: { metrics: [] } };
    await ingest(post("", body));
    expect(hash["2026-12-22|hr"]).toBe('{"100":2}');
    delete keys["health:google-synced"];
    await ingest(post("", body));
    const days = google.ranges.map(({ startTime, endTime }) => (Date.parse(endTime) - Date.parse(startTime)) / 86400000);
    expect(days[0]).toBeGreaterThan(12);
    expect(days[0]).toBeLessThanOrEqual(14);
    expect(days[1]).toBeLessThan(3);
  });

  it("never holds up the HRV, and tries the two weeks again", async () => {
    keys["health:google"] = "refresh";
    google.heartFails = true;
    await ingest(post("", { data: { metrics: [] } }));
    expect(hash["2026-12-21|hrv-rmssd"]).toBe("41.3");
    expect(keys["health:google-heart"]).toBeUndefined();
  });

  it("builds up without a workout, but not from sitting", () => {
    expect(strain(heart({ 60: 500, 70: 300 }))).toBe(0);
    const walk = strain(heart({ 60: 500, 100: 60 }));
    expect(walk).toBeGreaterThan(15);
    expect(walk).toBeLessThan(35);
    expect(strain(heart({ 100: 120 }))).toBeGreaterThan(walk);
  });

  it("doesn't count a workout twice, nor lose one the watch missed", () => {
    const alone = strain({ ...rest, ...workout(60, 140) });
    expect(strain({ ...heart({ 140: 60 }), ...workout(60, 140) })).toBe(alone);
    expect(strain({ ...heart({ 60: 60 }), ...workout(60, 140) })).toBe(alone);
    expect(strain({ ...heart({ 140: 60, 100: 60 }), ...workout(60, 140) })).toBeGreaterThan(alone);
  });

  it("counts a workout two devices recorded once, and two in a row twice", () => {
    const at = (id: string, start: string, minutes: number) => ({ id, name: "Running", start: `2026-12-22 ${start}`, minutes });
    const ids = (...workouts: ReturnType<typeof at>[]) => withoutDoubles(workouts).map(({ id }) => id);
    expect(ids(at("watch", "14:52", 27), at("fitbit", "14:50", 31))).toEqual(["fitbit"]);
    expect(ids(at("run", "14:50", 31), at("ride", "15:20", 20))).toEqual(["run", "ride"]);
    expect(ids(at("morning", "08:00", 30), at("evening", "18:00", 30))).toEqual(["morning", "evening"]);
  });

  /* Made-up days in the shape of the three the scale was set on (model.ts). When this fails, the
     scale has moved: compare with Bevel again before changing the numbers here. */
  it("stays on the scale set against Bevel", () => {
    const quiet = { 60: 500, 72: 150, 80: 40, 100: 15, 115: 10 };
    const run = { 60: 500, 72: 150, 80: 80, 100: 25, 142: 28 };
    const intervals = { 60: 500, 72: 150, 82: 80, 92: 45, 120: 25, 140: 25, 158: 25 };
    const near = (minutes: Record<string, number>, bevel: number) => expect(Math.abs(strain(heart(minutes)) - bevel)).toBeLessThanOrEqual(6);
    near(quiet, 20);
    near(run, 47);
    near(intervals, 74);
  });

  it("rises smoothly from rest to light effort", () => {
    const at = (bpm: number) => dayTrimp({ [bpm]: 60 }, 50, 150);
    expect(at(65)).toBe(0);
    expect(at(70)).toBeGreaterThan(0);
    expect(at(70)).toBeLessThan(at(75));
  });
});

describe("Google's HRV beside Apple's", () => {
  const days = (from: number, count: number, kind: string, ms: (i: number) => number) =>
    Object.fromEntries(Array.from({ length: count }, (_, i) => [`2026-12-${String(from + i).padStart(2, "0")}|${kind}`, String(ms(i))]));

  it("skips what it can't read", () => {
    expect(parseDailyHrv(null)).toEqual({});
    expect(parseDailyHrv({ dataPoints: [{}, { dailyHeartRateVariability: { date: { year: 2026 }, averageHeartRateVariabilityMilliseconds: 40 } }, point(3, 0)] })).toEqual({});
  });

  it("is scored only against itself, and wins on a day with both", () => {
    /* Apple's run near 70, Google's near 40: compared with each other, today would score 0. */
    const fields = { ...days(1, 10, "hrv", (i) => 68 + (i % 2) * 4), ...days(11, 6, "hrv-rmssd", (i) => 39 + (i % 2) * 2), "2026-12-16|hrv": "40" };
    const health = buildHealth(fields)!;
    const recovery = health.today.find((ring) => ring.name === "Recovery")!.value!;
    expect(recovery).toBeGreaterThan(50);
    expect(recovery).toBeLessThan(90);
    expect(recoveryScore([...Array(8)].map((_, i) => ({ date: `2026-12-0${i + 1}`, ...(i < 7 ? { hrv: 70 } : { rmssd: 40 }), workouts: [] })), 7)).toBeUndefined();
  });

  it("leaves Apple's score standing until Google has enough nights", () => {
    const fields = { ...days(1, 10, "hrv", (i) => 68 + (i % 2) * 4), ...days(9, 2, "hrv-rmssd", () => 40) };
    const score = (from: Record<string, string>) => buildHealth(from)!.recovery.at(-1);
    expect(score(fields)).toEqual(score(days(1, 10, "hrv", (i) => 68 + (i % 2) * 4)));
  });

  it("isn't taken for Apple's when the phone sends it back", () => {
    const fields = { ...days(1, 10, "hrv", (i) => 68 + (i % 2) * 4), "2026-12-11|hrv-rmssd": "41.3", "2026-12-11|hrv": "41" };
    expect(buildHealth(fields)!.recovery.at(-1)!.date).toBe("2026-12-10");
  });

  it("never shares a line with it on the chart", () => {
    const health = buildHealth({ ...days(1, 14, "hrv", () => 70), ...days(15, 7, "hrv-rmssd", () => 40) })!;
    expect(new Set(health.hrv.map((week) => week.value))).toEqual(new Set([70]));
  });
});
