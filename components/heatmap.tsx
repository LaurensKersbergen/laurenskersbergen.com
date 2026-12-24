import type { CSSProperties } from "react";
import type { Day } from "@/lib/github";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const utc = (date: string) => new Date(`${date}T00:00:00Z`);

/**
 * A year of days as a grid, GitHub's way: a column a week, Sunday at the top, each square shaded
 * by its level (0 to 4) in one ink, lighter to darker. The months run along the top and three
 * weekdays down the side; under it the scale from less to more. Each square says its day and
 * count on hover, in `unit`s ("contribution", "workout").
 */
export function Heatmap({ days, unit, label }: { days: Day[]; unit: string; label: string }) {
  if (days.length === 0) return null;
  const offset = utc(days[0].date).getUTCDay();
  const weeks = Math.ceil((offset + days.length) / 7);

  /* A month's name over the first week that starts in it. */
  const monthAt: { week: number; name: string }[] = [];
  days.forEach((day, i) => {
    const date = utc(day.date);
    if (date.getUTCDate() <= 7 && date.getUTCDay() === 0) monthAt.push({ week: Math.floor((offset + i) / 7), name: months[date.getUTCMonth()] });
  });

  return (
    <div className="heatmap" style={{ "--weeks": weeks } as CSSProperties}>
      {/* It scrolls sideways in a narrow column, so it takes focus for the arrow keys. */}
      <div className="heatmap__scroll" role="img" aria-label={label} tabIndex={0}>
        <div className="heatmap__months" aria-hidden="true">
          {monthAt.map((month) => (
            <span key={`${month.name}-${month.week}`} style={{ gridColumn: month.week + 2 }}>
              {month.name}
            </span>
          ))}
        </div>
        <div className="heatmap__grid">
          {["", "Mon", "", "Wed", "", "Fri", ""].map((name, row) => (
            <span key={row} className="heatmap__day" style={{ gridRow: row + 1 }} aria-hidden="true">
              {name}
            </span>
          ))}
          {days.map((day, i) => (
            <span
              key={day.date}
              className="heatmap__cell"
              data-level={day.level}
              style={{ gridColumn: Math.floor((offset + i) / 7) + 2, gridRow: ((offset + i) % 7) + 1 }}
              title={`${day.count === 0 ? "No" : day.count} ${unit}${day.count === 1 ? "" : "s"} on ${utc(day.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}`}
            />
          ))}
        </div>
      </div>
      <div className="heatmap__scale" aria-hidden="true">
        Less
        {[0, 1, 2, 3, 4].map((level) => (
          <span key={level} className="heatmap__cell" data-level={level} />
        ))}
        More
      </div>
    </div>
  );
}
