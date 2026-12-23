import { describe, expect, it } from "vitest";
import { withoutDoubles } from "./model";
import { parseExport } from "./parse";
import { deviceOf } from "./sources";

const watch = "Apple Watch van Laurens com.apple.health.1234";
const fitbit = "Google Health com.fitbit.FitbitMobile";

describe("one workout, two devices", () => {
  const at = (id: string, start: string, minutes: number, source?: string, name = "Outdoor Run") => ({ id, name, start: `2026-12-22 ${start}`, minutes, ...(source ? { source } : {}) });
  const ids = (...workouts: ReturnType<typeof at>[]) => withoutDoubles(workouts).map(({ id }) => id);

  it("keeps the preferred device's, even when it is shorter", () => {
    expect(ids(at("fitbit", "14:50", 31, fitbit), at("watch", "14:52", 27, watch))).toEqual(["watch"]);
  });

  it("keeps the longest when the source isn't known", () => {
    expect(ids(at("a", "14:52", 27), at("b", "14:50", 31))).toEqual(["b"]);
  });

  it("sees through another name for the same workout, but only between devices", () => {
    expect(ids(at("fitbit", "08:00", 60, fitbit, "Functional Strength Training"), at("watch", "08:00", 58, watch, "High Intensity Interval Training"))).toEqual(["watch"]);
    expect(ids(at("class", "08:00", 60, watch, "High Intensity Interval Training"), at("run", "08:10", 10, watch))).toEqual(["class", "run"]);
  });

  it("leaves workouts alone that overlap less than 80%", () => {
    expect(ids(at("run", "14:50", 30, watch), at("ride", "15:05", 30, fitbit))).toEqual(["run", "ride"]);
    expect(ids(at("morning", "08:00", 30, watch), at("evening", "18:00", 30, fitbit))).toEqual(["morning", "evening"]);
  });
});

describe("sources in an export", () => {
  it("are kept with a workout", () => {
    const { fields } = parseExport({ data: { workouts: [{ id: "a", name: "Outdoor Run", start: "2026-12-22 14:52:00 +0100", duration: 1620, source: { name: "Google Health", identifier: "com.fitbit.FitbitMobile" } }] } });
    expect(JSON.parse(fields["2026-12-22|w|a"]).source).toBe(fitbit);
    expect(deviceOf(fitbit)).toBe("Fitbit");
    expect(deviceOf(watch)).toBe("Apple Watch");
  });

  it("don't mix in one day's reading or one night", () => {
    const night = (hours: number, source: string) => ({ date: "2026-12-22 00:00:00 +0100", totalSleep: hours, sleepStart: "2026-12-21 23:00:00 +0100", sleepEnd: "2026-12-22 07:00:00 +0100", source });
    const { fields } = parseExport({
      data: {
        metrics: [
          { name: "resting_heart_rate", data: [{ qty: 60, date: "2026-12-22 00:00:00 +0100", source: "Apple Watch" }, { qty: 52, date: "2026-12-22 00:00:00 +0100", source: "Google Health" }, { qty: 58, date: "2026-12-10 00:00:00 +0100", source: "Apple Watch" }] },
          { name: "sleep_analysis", units: "hr", data: [night(7, "Apple Watch"), night(7.5, "Google Health")] },
        ],
      },
    });
    expect(fields["2026-12-22|rhr"]).toBe("52");
    expect(fields["2026-12-10|rhr"]).toBe("58");
    expect(JSON.parse(fields["2026-12-22|sleep"]).asleep).toBe(7.5);
  });
});
