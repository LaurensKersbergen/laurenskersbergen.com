import type { CSSProperties, ReactNode } from "react";

/*
 * The health page's charts, drawn on the server as plain SVG and HTML: no chart library. Marks
 * stretch with their box (preserveAspectRatio none) while labels stay HTML, so text is never
 * squashed. Every mark says its value on hover. Text is always in the page's inks; colour is only
 * on the marks.
 */

const shortDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** A handful of dates along the bottom, first to last. */
function Dates({ dates, count = 6 }: { dates: string[]; count?: number }) {
  /* Never more labels than dates: one reading gets one date, not the same date four times. */
  const n = Math.min(count, dates.length);
  const picks = n < 2 ? dates.slice(0, 1) : Array.from({ length: n }, (_, i) => dates[Math.round((i * (dates.length - 1)) / (n - 1))]);
  return (
    <div className="chart__x" aria-hidden="true">
      {picks.map((date) => (
        <span key={date}>{shortDate(date)}</span>
      ))}
    </div>
  );
}

/**
 * A score out of 100 as a ring: a thick arc that deepens
 * towards its end over a pale track, with a soft glow of its colour under it, on a raised disc; the
 * number in its middle, and its name under it. Nothing more, as in the health apps it borrows
 * from: what went into a score is the rest of the page's job.
 */
export function Ring({ name, value: score, hue }: { name: string; value?: number; hue: string }) {
  const r = 48;
  const length = 2 * Math.PI * r;
  /* A score is 0 to 100; a tracker that reports past either end is drawn, and read, at the end. */
  const value = Math.max(0, Math.min(100, Math.round(score ?? 0)));
  /* Without a score the ring keeps its place, empty, so the three always read as a set. */
  const missing = score === undefined;
  const id = `hring-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const arc = { cx: 60, cy: 60, r, fill: "none", strokeWidth: 13, strokeLinecap: "round" as const, strokeDasharray: `${(value / 100) * length} ${length}`, transform: "rotate(-90 60 60)" };
  return (
    <div className="hring" style={{ "--c": `var(--h-${hue})`, "--c2": `var(--h-${hue}-2)` } as CSSProperties}>
      <div className="hring__dial" role="img" aria-label={missing ? `${name}: no score yet` : `${name}: ${value} out of 100`}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <linearGradient id={id} x1="1" y1="0" x2="0" y2="1">
              <stop offset="0" className="hring__from" />
              <stop offset="1" className="hring__to" />
            </linearGradient>
            <filter id={`${id}-glow`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" />
            </filter>
          </defs>
          <circle cx="60" cy="60" r={r} fill="none" className="hring__track" strokeWidth="13" />
          {/* At zero there is no arc: a round cap alone would draw a dot. */}
          {value > 0 && (
            <>
              <circle {...arc} stroke={`url(#${id})`} filter={`url(#${id}-glow)`} className="hring__glow" />
              <circle {...arc} stroke={`url(#${id})`} />
            </>
          )}
        </svg>
        <span className="hring__value">{missing ? "–" : value}</span>
      </div>
      <p className="hring__name">{name}</p>
    </div>
  );
}

/*
 * Recovery keeps the Recovery ring's green: a level is how strongly a day is drawn in it, not a
 * different colour, so the chart reads as the same measure as the ring on the home page.
 */
export const recoveryLevels = [
  { name: "High", from: 67, strength: 1, color: "var(--h-green)" },
  { name: "Mid", from: 34, strength: 0.5, color: "color-mix(in oklab, var(--h-green) 50%, transparent)" },
  { name: "Low", from: 0, strength: 0.25, color: "color-mix(in oklab, var(--h-green) 25%, transparent)" },
];
export const levelOf = (value: number) => recoveryLevels.find((level) => value >= level.from)!;

/**
 * A bar a day, 0 to 100, in the Recovery ring's gradient: light at 0 and deepening towards 100, so
 * a better day reaches a deeper green. High, mid and low recovery set how strongly a bar is drawn.
 */
export function DayBars({ days }: { days: { date: string; value: number }[] }) {
  const step = 10;
  const id = `recovery-${days.length}`;
  return (
    <div className="chart">
      <div className="chart__y" aria-hidden="true">
        {[100, 67, 33, 0].map((tick) => (
          <span key={tick} style={{ top: `${100 - tick}%` }}>
            {tick}%
          </span>
        ))}
      </div>
      <div className="chart__plot" style={{ "--h": "11rem" } as CSSProperties}>
        {[100, 67, 33].map((tick) => (
          <i key={tick} className="chart__grid" style={{ top: `${100 - tick}%` }} />
        ))}
        <svg viewBox={`0 0 ${days.length * step} 100`} preserveAspectRatio="none" role="img" aria-label={`Daily recovery over ${days.length} days`}>
          <defs>
            <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="0" y2="0">
              <stop offset="0" stopColor="var(--h-green-2)" />
              <stop offset="1" stopColor="var(--h-green)" />
            </linearGradient>
          </defs>
          {days.map((day, i) => (
            <rect key={day.date} x={i * step + 2} y={100 - day.value} width={step - 4} height={day.value} rx="2" fill={`url(#${id})`} fillOpacity={levelOf(day.value).strength}>
              <title>{`${shortDate(day.date)}: ${day.value}% (${levelOf(day.value).name.toLowerCase()})`}</title>
            </rect>
          ))}
        </svg>
      </div>
      <Dates dates={days.map((day) => day.date)} />
    </div>
  );
}

type Point = { date: string; value: number };
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * One measure over time as a line in its colour, between a low and a high tick. Behind the line a
 * band marks his usual range (a standard deviation either side of the average) and a dashed line
 * the average itself; a dot marks the latest value.
 */
export function Line({ points, min, max, unit, label, hue }: { points: Point[]; min: number; max: number; unit: string; label: string; hue: string }) {
  /* A single reading sits at the right edge, where the latest always is, with a flat line to it. */
  const x = (i: number) => (points.length > 1 ? (i / (points.length - 1)) * 100 : 100);
  const y = (value: number) => Math.max(0, Math.min(100, 100 - ((value - min) / (max - min)) * 100));
  const path = points.length > 1 ? points.map((point, i) => `${i ? "L" : "M"}${x(i).toFixed(2)} ${y(point.value).toFixed(2)}`).join(" ") : `M0 ${y(points[0].value).toFixed(2)} L100 ${y(points[0].value).toFixed(2)}`;
  const mid = (min + max) / 2;
  const values = points.map((point) => point.value);
  const average = mean(values);
  const spread = Math.sqrt(mean(values.map((value) => (value - average) ** 2)));
  const latest = points[points.length - 1];
  return (
    <div className="chart" style={{ "--c": `var(--h-${hue})` } as CSSProperties}>
      <div className="chart__y" aria-hidden="true">
        {[max, mid, min].map((tick) => (
          <span key={tick} style={{ top: `${y(tick)}%` }}>
            {tick}
            {unit}
          </span>
        ))}
      </div>
      <div className="chart__plot" style={{ "--h": "7.5rem" } as CSSProperties}>
        {[max, mid, min].map((tick) => (
          <i key={tick} className="chart__grid" style={{ top: `${y(tick)}%` }} />
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={label}>
          <rect x="0" y={y(average + spread)} width="100" height={y(average - spread) - y(average + spread)} className="chart__band">
            <title>{`Usual range: ${(average - spread).toFixed(1)} to ${(average + spread).toFixed(1)}${unit}`}</title>
          </rect>
          <path d={`M0 ${y(average)} L100 ${y(average)}`} className="chart__average" vectorEffect="non-scaling-stroke" />
          <path d={path} className="chart__line" vectorEffect="non-scaling-stroke" />
          {points.map((point, i) => (
            <rect key={point.date} x={x(i) - 50 / points.length} y="0" width={100 / points.length} height="100" fill="transparent">
              <title>{`Week to ${shortDate(point.date)}: ${point.value}${unit}`}</title>
            </rect>
          ))}
        </svg>
        <i className="chart__dot" style={{ top: `${y(latest.value)}%` }} aria-hidden="true" />
      </div>
      <Dates dates={points.map((point) => point.date)} count={4} />
    </div>
  );
}

/**
 * One measure as a card: its name behind a small icon, the latest value in large figures with its
 * unit, and the line over time. How the latest sits against his usual range is the chart's job (the
 * band and the dot at its end), so the card adds no verdict of its own.
 */
export function Metric({ name, icon, points, unit, hue, min, max, tick = "", label }: { name: string; icon: ReactNode; points: Point[]; unit: string; hue: string; min: number; max: number; tick?: string; label: string }) {
  /* Nothing recorded yet: the card keeps its name and its place, and says so. */
  if (points.length === 0) {
    return (
      <div className="tile metric" data-reveal>
        <div className="metric__top">
          <h3 className="metric__name">
            <span className="metric__icon" style={{ color: `var(--h-${hue})` }}>
              {icon}
            </span>
            {name}
          </h3>
        </div>
        <p className="metric__empty">No readings yet</p>
      </div>
    );
  }
  const latest = points[points.length - 1].value;
  return (
    <div className="tile metric" data-reveal>
      <div className="metric__top">
        <h3 className="metric__name">
          <span className="metric__icon" style={{ color: `var(--h-${hue})` }}>
            {icon}
          </span>
          {name}
        </h3>
      </div>
      <p className="metric__figure">
        <b>{latest.toLocaleString("en-US", { maximumFractionDigits: 1 })}</b> {unit}
      </p>
      <Line points={points} min={min} max={max} unit={tick} label={label} hue={hue} />
    </div>
  );
}

const clock = (hoursAfterSix: number) => {
  const hour = (18 + Math.floor(hoursAfterSix)) % 24;
  const minutes = Math.round((hoursAfterSix % 1) * 60);
  return `${hour % 12 || 12}:${String(minutes).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
};

/**
 * Each night as a bar from falling asleep (top) to waking (bottom), on a clock that runs down, in
 * the Sleep ring's gradient: light as he falls asleep, deepening towards waking.
 */
export function Nights({ nights }: { nights: { date: string; asleep: number; awake: number }[] }) {
  const from = 2; // 8 PM
  const to = 16; // 10 AM
  const y = (hours: number) => ((hours - from) / (to - from)) * 100;
  const step = 10;
  const ticks = [4, 6, 8, 10, 12, 14];
  return (
    <div className="chart">
      <div className="chart__y" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick} style={{ top: `${y(tick)}%` }}>
            {clock(tick).replace(":00", "")}
          </span>
        ))}
      </div>
      <div className="chart__plot" style={{ "--h": "13rem" } as CSSProperties}>
        {ticks.map((tick) => (
          <i key={tick} className="chart__grid" style={{ top: `${y(tick)}%` }} />
        ))}
        <svg viewBox={`0 0 ${nights.length * step} 100`} preserveAspectRatio="none" role="img" aria-label={`Bedtime and wake-up over ${nights.length} nights`}>
          <defs>
            <linearGradient id="nights" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--h-indigo-2)" />
              <stop offset="1" stopColor="var(--h-indigo)" />
            </linearGradient>
          </defs>
          {nights.map((night, i) => (
            <rect key={night.date} x={i * step + 2.5} y={y(night.asleep)} width={step - 5} height={y(night.awake) - y(night.asleep)} rx="2.5" fill="url(#nights)">
              <title>{`${shortDate(night.date)}: asleep ${clock(night.asleep)}, awake ${clock(night.awake)}`}</title>
            </rect>
          ))}
        </svg>
      </div>
      <Dates dates={nights.map((night) => night.date)} count={5} />
    </div>
  );
}

const duration = (minutes: number) => minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;

/*
 * Sleep stages in the Sleep ring's indigo: deeper sleep in deeper colour, and time awake in the
 * page's grey, since it isn't sleep. A stage the tracker names otherwise falls back to the grey.
 */
const stageColors: Record<string, string> = {
  Deep: "var(--h-indigo)",
  REM: "var(--h-indigo-2)",
  Light: "color-mix(in oklab, var(--h-indigo-2) 45%, var(--tile-ground))",
};
const awake = "color-mix(in oklab, var(--ink) 14%, var(--tile-ground))";

/** Last night split into its stages: one bar, a colour a stage, and each stage named under it. */
export function Stages({ stages }: { stages: { name: string; minutes: number }[] }) {
  const total = stages.reduce((sum, stage) => sum + stage.minutes, 0);
  const fill = (name: string) => stageColors[name] ?? awake;
  return (
    <div>
      <div className="stages__bar" role="img" aria-label={stages.map((stage) => `${stage.name} ${duration(stage.minutes)}`).join(", ")}>
        {stages.map((stage) => (
          <span key={stage.name} style={{ flexGrow: stage.minutes, background: fill(stage.name) }} title={`${stage.name}: ${duration(stage.minutes)}`} />
        ))}
      </div>
      <dl className="stages__legend">
        {stages.map((stage) => (
          <div key={stage.name}>
            <dt>
              <i style={{ background: fill(stage.name) }} />
              {stage.name}
            </dt>
            <dd>
              {duration(stage.minutes)} <span>{Math.round((stage.minutes / total) * 100)}%</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
