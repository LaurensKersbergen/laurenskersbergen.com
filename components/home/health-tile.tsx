import Link from "next/link";
import { ArrowRightIcon, BoltIcon, HeartIcon } from "@kit/ui";
import { Metric, Ring } from "@/components/health/charts";
import { getHealth } from "@/lib/health/data";

/**
 * Health on the home page: today as the three rings the health page opens with, and under them
 * resting HRV and resting heart rate, each a card with its latest value and its line. The
 * heading's link goes to the health page, where all of it is. The numbers are the health page's
 * (lib/health/data.ts); the props replace them, for the stress-test fixtures.
 */
type Series = { date: string; value: number }[];

export async function HealthTile(props: { rings?: readonly { name: string; value: number; hue: string }[]; heartRateVariability?: Series; heartRate?: Series }) {
  const health = await getHealth();
  const { rings = health.today, heartRateVariability = health.hrv, heartRate = health.restingHeartRate } = props;
  const hrvRange = props.heartRateVariability ? ([50, 80] as const) : health.ranges.hrv;
  const restRange = props.heartRate ? ([46, 58] as const) : health.ranges.restingHeartRate;
  return (
    <section aria-labelledby="health-title" className="tile-section">
      <div className="tile-head" data-reveal>
        <h2 id="health-title" className="tile-title">
          Health
        </h2>
        <Link href="/health" className="tile-link">
          All health data
          <ArrowRightIcon size={14} />
        </Link>
      </div>
      <div className="health-tile">
        {rings.length > 0 && (
          <div className="health-today__rings" data-reveal>
            {rings.map((ring) => (
              <Ring key={ring.name} {...ring} />
            ))}
          </div>
        )}
        <div className="tile-pair">
          <Metric name="Resting HRV" icon={<BoltIcon size={14} />} points={heartRateVariability} unit="ms" hue="green" min={hrvRange[0]} max={hrvRange[1]} label="Heart rate variability, weekly average" />
          <Metric name="Resting heart rate" icon={<HeartIcon size={14} />} points={heartRate} unit="bpm" hue="red" min={restRange[0]} max={restRange[1]} label="Resting heart rate, weekly average" />
        </div>
      </div>
    </section>
  );
}
