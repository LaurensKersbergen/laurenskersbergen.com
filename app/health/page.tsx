import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { BoltIcon, HeartIcon, MoonIcon } from "@kit/ui";
import { Heatmap } from "@/components/heatmap";
import { Breadcrumb } from "@/components/breadcrumb";
import { SubscribeCard } from "@/components/subscribe";
import { DayBars, levelOf, Metric, Nights, recoveryLevels, Ring, Stages } from "@/components/health/charts";
import { JsonLd } from "@/components/json-ld";
import { getHealth } from "@/lib/health/data";
import { healthIntro, healthSource } from "@/lib/profile";
import { healthGraph, pageMetadata } from "@/lib/seo";
import "../home.css";

/* For search results and link previews. */
const metaDescription = "The health data of Laurens Kersbergen, kept up to date from Fitbit and Apple Health: recovery, heart rate variability, sleep, CrossFit and HYROX training.";

export const metadata: Metadata = pageMetadata({ title: "Health", description: metaDescription, path: "/health" });

/** A chart's place when it has nothing to draw yet. */
const Empty = () => <p className="metric__empty">No readings yet</p>;

/**
 * The health page: today as three rings, then recovery, sleep and training, each a heading over
 * one or more tiles. The numbers come from Apple Health through Health Auto Export (lib/health),
 * which also works out the three scores; until any arrive, previews show made-up ones.
 */
export default async function HealthPage() {
  const { asOf, today, recovery, hrv, restingHeartRate, sleepHours, nights, stages, training, sports, activities, ranges } = await getHealth();
  const date = asOf && new Date(`${asOf}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const counts = recoveryLevels.map((level) => ({ ...level, days: recovery.filter((day) => levelOf(day.value) === level).length }));
  const workouts = training.reduce((sum, day) => sum + day.count, 0);
  const most = Math.max(...sports.map((sport) => sport.hours));
  const lastNight = stages.reduce((sum, stage) => sum + stage.minutes, 0);

  return (
    <div className="page-top">
      <div className="shell">
        <JsonLd data={healthGraph(metaDescription)} />
        <Breadcrumb trail={[{ label: "Health" }]} />
        <header className="health-hero" data-reveal>
          <div>
            <h1 className="display-xl">Health</h1>
            <p className="intro-text">
              {healthIntro} <span className="health-hero__muted">{healthSource}</span>
            </p>
          </div>
          <div className="health-today">
            <div className="health-today__rings">
              <div className="health-today__head">
                <h2 className="health-today__title">Today</h2>
                {date && (
                  <time className="chip" dateTime={asOf}>
                    {date}
                  </time>
                )}
              </div>
              {today.map((ring) => (
                <Ring key={ring.name} {...ring} />
              ))}
              {today.length === 0 && <Empty />}
            </div>
          </div>
        </header>

        <section aria-labelledby="recovery-title" className="health-section">
          <div className="tile-head" data-reveal>
            <h2 id="recovery-title" className="tile-title">
              Recovery
            </h2>
          </div>
          <div className="tile" data-reveal>
            <div className="tile__top">
              <h3 className="tile__name">Daily recovery</h3>
              <ul className="legend">
                {counts.map((level) => (
                  <li key={level.name}>
                    <i style={{ background: level.color }} />
                    {level.name} <b>{level.days}</b>
                  </li>
                ))}
              </ul>
            </div>
            {recovery.length ? (
              <>
                <div className="only-wide">
                  <DayBars days={recovery} />
                </div>
                <div className="only-narrow">
                  <DayBars days={recovery.slice(-60)} />
                </div>
              </>
            ) : (
              <Empty />
            )}
          </div>
          <div className="tile-pair">
            <Metric name="Resting HRV" icon={<BoltIcon size={14} />} points={hrv} unit="ms" hue="green" min={ranges.hrv[0]} max={ranges.hrv[1]} label="Heart rate variability, weekly average" />
            <Metric name="Resting heart rate" icon={<HeartIcon size={14} />} points={restingHeartRate} unit="bpm" hue="red" min={ranges.restingHeartRate[0]} max={ranges.restingHeartRate[1]} label="Resting heart rate, weekly average" />
          </div>
        </section>

        <section aria-labelledby="sleep-title" className="health-section">
          <div className="tile-head" data-reveal>
            <h2 id="sleep-title" className="tile-title">
              Sleep
            </h2>
          </div>
          <div className="tile" data-reveal>
            <div className="tile__top">
              <h3 className="tile__name">Bedtime and wake-up</h3>
            </div>
            {nights.length ? <Nights nights={nights} /> : <Empty />}
          </div>
          <div className="tile-pair">
            <div className="tile" data-reveal>
              <div className="tile__top">
                <h3 className="tile__name">Last night</h3>
                {lastNight > 0 && (
                  <p className="tile__figure">
                    <b>
                      {Math.floor(lastNight / 60)}h {lastNight % 60}m
                    </b>{" "}
                    in bed
                  </p>
                )}
              </div>
              {stages.length ? <Stages stages={stages} /> : <Empty />}
            </div>
            <Metric name="Average sleep" icon={<MoonIcon size={14} />} points={sleepHours} unit="h" hue="indigo" min={ranges.sleepHours[0]} max={ranges.sleepHours[1]} tick="h" label="Hours asleep a night, weekly average over a year" />
          </div>
        </section>

        <section aria-labelledby="training-title" className="health-section">
          <div className="tile-head" data-reveal>
            <h2 id="training-title" className="tile-title">
              Training
            </h2>
          </div>
          <div className="tile" data-reveal>
            <div className="tile__top">
              <h3 className="tile__name">Every day</h3>
            </div>
            {training.length ? (
              <div style={{ "--heat": "var(--h-orange)" } as CSSProperties}>
                <Heatmap days={training} unit="workout" label={`${workouts} workouts in the last year, a square a day, darker for harder days`} />
              </div>
            ) : (
              <Empty />
            )}
          </div>
          <div className="tile-pair">
            <div className="tile" data-reveal>
              <div className="tile__top">
                <h3 className="tile__name">By sport</h3>
              </div>
              {sports.length === 0 && <Empty />}
              <ul className="sports">
                {sports.map((sport) => (
                  <li key={sport.name}>
                    <span className="sports__name">{sport.name}</span>
                    <span className="sports__meta">{sport.distance ?? `${sport.sessions} sessions`}</span>
                    <span className="sports__hours">{sport.hours} h</span>
                    <span className="sports__bar">
                      <i style={{ width: `${(sport.hours / most) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="tile" data-reveal>
              <div className="tile__top">
                <h3 className="tile__name">Recent activities</h3>
              </div>
              {activities.length === 0 && <Empty />}
              <ul className="activities">
                {activities.map((activity) => (
                  <li key={activity.id}>
                    <span className="activities__day">{activity.day}</span>
                    <span className="activities__sport">{activity.sport}</span>
                    <span className="activities__detail">{activity.detail}</span>
                    <span className="activities__load">
                      <b>{activity.load}</b> load
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>
      <div className="page-subscribe">
        <SubscribeCard />
      </div>
    </div>
  );
}
