import { describe, expect, it } from "vitest";
import { assemble, bounds, buildHealth, recoveryScore, sleepScore, sportName, strainScore, trimp } from "./model";
import { clock, parseExport } from "./parse";

/* Shaped like Health Auto Export's JSON (version 2), trimmed to the fields the page reads. */
const payload = {
  data: {
    metrics: [
      {
        name: "heart_rate_variability",
        units: "ms",
        data: [
          { qty: 60, date: "2026-12-20 03:10:00 +0100", source: "Apple Watch" },
          { qty: 70, date: "2026-12-20 04:10:00 +0100", source: "Apple Watch" },
          { qty: 72, date: "2026-12-21 03:00:00 +0100", source: "Apple Watch" },
        ],
      },
      { name: "resting_heart_rate", units: "count/min", data: [{ qty: 51, date: "2026-12-21 00:00:00 +0100" }] },
      {
        name: "sleep_analysis",
        units: "hr",
        data: [{ date: "2026-12-21 00:00:00 +0100", totalSleep: 7.5, asleep: 0, core: 4, deep: 1.5, rem: 2, awake: 0.4, sleepStart: "2026-12-20 23:20:00 +0100", sleepEnd: "2026-12-21 07:10:00 +0100", source: "Apple Watch" }],
      },
      { name: "step_count", units: "count", data: [{ qty: 8500, date: "2026-12-21 14:30:00 +0100" }] },
    ],
    workouts: [
      {
        id: "A1",
        name: "Functional Strength Training",
        start: "2026-12-21 18:00:00 +0100",
        end: "2026-12-21 19:00:00 +0100",
        duration: 3600,
        heartRate: { min: { qty: 80, units: "count/min" }, avg: { qty: 141, units: "count/min" }, max: { qty: 178, units: "count/min" } },
      },
      { id: "B2", name: "Outdoor Run", start: "2026-12-19 08:00:00 +0100", end: "2026-12-19 08:42:00 +0100", duration: 2520, distance: { qty: 5, units: "mi" }, avgHeartRate: { qty: 148, units: "count/min" } },
    ],
  },
};

describe("parseExport", () => {
  it("keeps the phone's clock, whatever the offset", () => {
    expect(clock("2026-12-21 07:04:00 -0800")).toBe("2026-12-21 07:04");
    expect(clock("2026-12-21T07:04:00Z")).toBe("2026-12-21 07:04");
    expect(clock("not a date")).toBeUndefined();
  });

  it("averages a day's HRV, and files sleep under the morning it ends", () => {
    const { fields, counts } = parseExport(payload);
    expect(fields["2026-12-20|hrv"]).toBe("65");
    expect(fields["2026-12-21|hrv"]).toBe("72");
    expect(fields["2026-12-21|rhr"]).toBe("51");
    expect(JSON.parse(fields["2026-12-21|sleep"])).toMatchObject({ asleep: 7.5, deep: 1.5, rem: 2, core: 4, from: "2026-12-20 23:20", to: "2026-12-21 07:10" });
    expect(counts).toEqual({ hrv: 2, restingHeartRate: 1, nights: 1, workouts: 2 });
  });

  it("reads both workout heart-rate shapes and converts miles", () => {
    const { fields } = parseExport(payload);
    expect(JSON.parse(fields["2026-12-21|w|A1"])).toEqual({ id: "A1", name: "Functional Strength Training", start: "2026-12-21 18:00", minutes: 60, avgHr: 141, maxHr: 178 });
    expect(JSON.parse(fields["2026-12-19|w|B2"])).toMatchObject({ minutes: 42, avgHr: 148, km: 8.05 });
  });

  it("accepts the export without its data wrapper, and sums sleep stage by stage", () => {
    const { fields } = parseExport({
      metrics: [
        {
          name: "sleep_analysis",
          units: "hr",
          data: [
            { startDate: "2026-12-20 23:30:00 +0100", endDate: "2026-12-21 02:30:00 +0100", qty: 3, value: "Core" },
            { startDate: "2026-12-21 02:30:00 +0100", endDate: "2026-12-21 03:00:00 +0100", qty: 0.5, value: "Awake" },
            { startDate: "2026-12-21 03:00:00 +0100", endDate: "2026-12-21 04:00:00 +0100", qty: 1, value: "Deep" },
            { startDate: "2026-12-20 23:00:00 +0100", endDate: "2026-12-21 07:00:00 +0100", qty: 8, value: "In Bed" },
          ],
        },
      ],
    });
    expect(JSON.parse(fields["2026-12-21|sleep"])).toEqual({ asleep: 4, core: 3, deep: 1, awake: 0.5, from: "2026-12-20 23:30", to: "2026-12-21 04:00" });
  });

  it("ignores what it doesn't know", () => {
    expect(parseExport(null).fields).toEqual({});
    expect(parseExport({ data: { metrics: "nope", workouts: [{ name: "Run" }] } }).fields).toEqual({});
  });
});

describe("scores", () => {
  it("scores sleep on length, then on deep and REM", () => {
    expect(sleepScore({ asleep: 8, deep: 1.6, rem: 1.6, core: 4.8 })).toBe(100);
    expect(sleepScore({ asleep: 6 })).toBe(75);
    expect(sleepScore({ asleep: 6, deep: 0.6, rem: 0.6, core: 4.8 })).toBe(68);
    expect(sleepScore(undefined)).toBeUndefined();
  });

  it("puts a usual day at 50 and a better one higher", () => {
    const days = Array.from({ length: 12 }, (_, i) => ({ date: `2026-12-${String(i + 1).padStart(2, "0")}`, hrv: i % 2 ? 60 : 70, rhr: i % 2 ? 50 : 52, workouts: [] }));
    const usual = [...days, { date: "2026-12-13", hrv: Math.sqrt(60 * 70), rhr: 51, workouts: [] }];
    expect(recoveryScore(usual, 12)).toBe(50);
    const good = [...days, { date: "2026-12-13", hrv: 80, rhr: 48, workouts: [] }];
    expect(recoveryScore(good, 12)).toBeGreaterThan(80);
    expect(recoveryScore(days.slice(0, 3), 2)).toBeUndefined();
  });

  it("turns training load into strain that flattens near 100", () => {
    const hour = trimp({ id: "x", name: "Run", start: "2026-12-21 08:00", minutes: 60, avgHr: 128 }, 50, 180);
    expect(Math.round(hour)).toBe(73);
    expect(strainScore(hour)).toBe(38);
    expect(strainScore(0)).toBe(0);
    expect(strainScore(1000)).toBe(100);
  });

  it("rounds chart ticks outward to whole steps", () => {
    expect(bounds([{ date: "a", value: 55 }, { date: "b", value: 74 }], 5, [0, 1])).toEqual([50, 80]);
    expect(bounds([], 5, [40, 80])).toEqual([40, 80]);
  });
});

describe("buildHealth", () => {
  it("is empty without readings", () => {
    expect(buildHealth({})).toBeUndefined();
  });

  it("draws the page's shapes from saved fields", () => {
    const health = buildHealth(parseExport(payload).fields)!;
    expect(health.asOf).toBe("2026-12-21");
    expect(health.today.map((ring) => ring.name)).toEqual(["Strain", "Recovery", "Sleep"]);
    /* Two days of HRV is too little for a recovery score, so its ring is there without one. */
    expect(health.today[1].value).toBeUndefined();
    expect(health.stages.map((stage) => stage.name)).toEqual(["Deep", "REM", "Light", "Awake"]);
    expect(health.nights).toEqual([{ date: "2026-12-21", asleep: 5.33, awake: 13.17 }]);
    expect(health.training).toHaveLength(364);
    expect(health.training.at(-1)).toMatchObject({ date: "2026-12-21", count: 1 });
    expect(health.activities.map((activity) => activity.day)).toEqual(["Today", "Saturday"]);
    expect(health.activities.map((activity) => activity.sport)).toEqual(["Strength training", "Running"]);
    expect(health.activities[1].detail).toBe("42m · 8.1 km · 148 bpm");
    expect(health.sports.find((sport) => sport.name === "Running")).toMatchObject({ sessions: 1, distance: "8 km" });
  });

  it("names a workout in English, also when the phone sends it in Dutch", () => {
    expect(["Buiten Rennen", "Outdoor Run", "Binnen Wandelen", "Fietsen", "High Intensity Intervaltraining"].map(sportName)).toEqual(["Running", "Running", "Walking", "Cycling", "HIIT"]);
    expect(sportName("Yoga")).toBe("Yoga");
  });

  it("skips a damaged field instead of failing", () => {
    expect(assemble({ "2026-12-21|sleep": "{oops", "2026-12-21|hrv": "64" })).toEqual([{ date: "2026-12-21", hrv: 64, workouts: [] }]);
  });
});
