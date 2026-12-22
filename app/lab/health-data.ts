import { buildHealth, type Health } from "@/lib/health/model";
import { readFields } from "@/lib/health/store";
import * as sample from "./sample";

/**
 * The health page's numbers: the real ones once Health Auto Export has sent any (lib/health), and
 * until then the made-up ones in ./sample.ts, so a preview still shows the layout. The live site
 * never shows made-up numbers: there, no data yet means empty charts that say so.
 */
export async function getHealth(): Promise<Health> {
  try {
    const real = buildHealth(await readFields());
    if (real) return real;
  } catch (error) {
    console.error("Health data could not be read:", error);
  }
  return process.env.VERCEL_ENV === "production" ? empty : made;
}

const empty: Health = {
  asOf: "",
  today: [],
  recovery: [],
  hrv: [],
  restingHeartRate: [],
  sleepHours: [],
  nights: [],
  stages: [],
  training: [],
  sports: [],
  activities: [],
  ranges: { hrv: [50, 80], restingHeartRate: [46, 58], sleepHours: [6, 9] },
};

const made: Health = {
  asOf: sample.sampleDate,
  today: sample.today.map((ring) => ({ ...ring })),
  recovery: sample.recovery,
  hrv: sample.hrv,
  restingHeartRate: sample.restingHeartRate,
  sleepHours: sample.sleepHours,
  nights: sample.nights,
  stages: sample.stages,
  training: sample.training,
  sports: sample.sports,
  activities: sample.activities.map((activity) => ({ ...activity, id: activity.day })),
  ranges: { hrv: [50, 80], restingHeartRate: [46, 58], sleepHours: [6, 9] },
};
