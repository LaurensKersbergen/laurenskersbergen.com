"use client";

import type { CSSProperties, ReactNode } from "react";
import { Avatar, Button, Facepile, Popover, Roll, Spinner, Stage, Window, type Act, type Rect } from "@/components/stageshow/kit";
import type { SceneProps } from "./index";
import { JiraMark, MiroAIGlyph, MiroIcon, MiroWordmark, type MiroIconName } from "./miro-icons";
import "./miro.css";

/*
 * Miro: three things a team does on one board, drawn in the board's own measurements, colours, icons
 * and words, taken from Miro's client (its design tokens, the selection's context toolbar and its
 * Miro AI menu, the data table, the journey map widget). The content is the fictional payments team
 * from Laurens's Tables case study.
 *
 * - Stickies become structure: a group of stickies is selected and turned into a table with Miro
 *   AI; the table lands beside the stickies, and its records switch between Table, Kanban and
 *   Timeline.
 * - Roadmapping, Jira in: a ticket slips in Jira, its card on the board takes the new date, the
 *   synced table syncs and the bar on the timeline moves with it. Jira stays the system of record.
 * - Customer journey mapping: the journey map widget from a workshop, its pain points beside the
 *   research they came from, and one pain point already a Jira ticket.
 *
 * Miro's colours stay paper-like in dark mode, as on a Miro board: stickies and the status, bar and
 * phase colours keep their light fills and dark ink.
 */

/* ------------------------------------------------------------------------------------------------
 * The palette (Miro's miro2024 widget colours: fill, border, ink) and the plan's records.
 * --------------------------------------------------------------------------------------------- */

type Tone = "yellow" | "orange" | "red" | "green" | "cyan" | "violet" | "gray";
type Status = "notStarted" | "progress" | "risk" | "blocked" | "done";
const STATUS: Record<Status, { label: string; tone: Tone }> = {
  notStarted: { label: "Not started", tone: "gray" },
  progress: { label: "In progress", tone: "cyan" },
  risk: { label: "At risk", tone: "yellow" },
  blocked: { label: "Blocked", tone: "red" },
  done: { label: "Done", tone: "green" },
};
const ORDER: Status[] = ["notStarted", "progress", "risk", "blocked", "done"];

/** Select-field chips in the data table (the client's mild fills). */
type SelectTone = "sunshine" | "cyan" | "coal" | "lilac";
type FieldChip = { label: string; tone: SelectTone };
type Rec = {
  name: string;
  type: FieldChip;
  status: Status;
  owner: string;
  due: string;
  /** Start and due date on the timeline, in days from Mon 14 September 2026. */
  from: number;
  to: number;
  fill: string;
};

const FIX: FieldChip = { label: "Fix", tone: "cyan" };
const MEASURE: FieldChip = { label: "Measure", tone: "sunshine" };
const RESEARCH: FieldChip = { label: "Research", tone: "lilac" };
const UPKEEP: FieldChip = { label: "Upkeep", tone: "coal" };

/* Each record is a sticky first (its fill). */
const RECORDS: Rec[] = [
  { name: "Apple Pay in NL", type: FIX, status: "progress", owner: "Priya", due: "Oct 14", from: 14, to: 31, fill: "#FFF79E" },
  { name: "Refund emails", type: MEASURE, status: "done", owner: "Tom", due: "Oct 2", from: 3, to: 19, fill: "#D1F09F" },
  { name: "3DS2 migration", type: FIX, status: "risk", owner: "Ana", due: "Nov 6", from: 28, to: 54, fill: "#FFD2F2" },
  { name: "Fraud rules v2", type: RESEARCH, status: "blocked", owner: "Marco", due: "Oct 21", from: 21, to: 38, fill: "#FFB575" },
  { name: "Invoice export", type: UPKEEP, status: "notStarted", owner: "Priya", due: "Nov 5", from: 35, to: 53, fill: "#FFF79E" },
  { name: "Checkout copy", type: MEASURE, status: "done", owner: "Tom", due: "Sep 30", from: 1, to: 17, fill: "#B2D0FE" },
];

function Chip({ status }: { status: Status }) {
  return (
    <span className="mr-chip" data-tone={STATUS[status].tone}>
      {STATUS[status].label}
    </span>
  );
}

function SelectChip({ chip }: { chip: FieldChip }) {
  return (
    <span className="mr-schip" data-tone={chip.tone}>
      {chip.label}
    </span>
  );
}

/* ------------------------------------------------------------------------------------------------
 * The board: Miro's canvas and its floating chrome. Content goes under the chrome.
 * --------------------------------------------------------------------------------------------- */

const TOOLS: MiroIconName[] = ["cursor", "sticky", "text", "shapes", "pen", "comment", "frame", "plus"];

function Board({ title, people, children }: { title: string; people: string[]; children: ReactNode }) {
  return (
    <div className="mr-board">
      {children}
      <div className="mr-panel mr-head">
        <span className="mr-head__logo">
          <MiroWordmark height={14} />
        </span>
        <span className="mr-head__title">{title}</span>
        <span className="mr-iconbtn">
          <MiroIcon name="search" size={18} />
        </span>
      </div>
      <span className="mr-sidekick" aria-hidden>
        <MiroIcon name="sparks" size={20} />
      </span>
      <div className="mr-panel mr-tools" aria-hidden>
        {TOOLS.map((tool, i) => (
          <span key={tool} className="mr-tool" data-on={i === 0 || undefined}>
            <MiroIcon name={tool} size={20} />
          </span>
        ))}
      </div>
      <div className="mr-panel mr-right">
        <Facepile names={people} size={28} overlap={6} />
        <Button variant="primary" className="mr-share">
          Share
        </Button>
      </div>
    </div>
  );
}
/* ------------------------------------------------------------------------------------------------
 * The data table widget: its format chip, its panel and toolbar, and its three layouts. One shell
 * for the plan and the roadmap; one table grid; one timeline, whose titles and bars share a row.
 * --------------------------------------------------------------------------------------------- */

type View = 0 | 1 | 2;
type Size = "wide" | "compact" | "cover";
type Sync = "synced" | "syncing";
const VIEW_NAME = ["table", "kanban", "timeline"];
/* The layout menu, in the client's order. */
const VIEW_MENU: { view?: View; label: string; icon: MiroIconName; beta?: boolean }[] = [
  { view: 0, label: "Table", icon: "table" },
  { view: 2, label: "Timeline", icon: "timeline" },
  { view: 1, label: "Kanban", icon: "kanban" },
  { label: "Matrix", icon: "matrix", beta: true },
  { label: "Tree", icon: "tree" },
];
const TOOLS_WIDE: MiroIconName[] = ["filter", "sort", "fields", "sliders", "insert", "search"];
const TOOLS_SHORT: MiroIconName[] = ["filter", "sort"];

/** The widget: the chip over its top-left corner, then the panel: toolbar and body. */
function Widget({
  title,
  view,
  size = "wide",
  sync,
  targets,
  menu,
  hover = -1,
  className,
  children,
}: {
  title: string;
  view: View;
  size?: Size;
  sync?: Sync;
  targets?: boolean;
  menu?: boolean;
  hover?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`mr-dtw${className ? ` ${className}` : ""}`} data-size={size} data-syncing={sync === "syncing" || undefined}>
      <div className="mr-dt-chip">
        <span className="mr-dt-chip__icon">
          <MiroIcon name="table" size={16} />
        </span>
        <span className="mr-dt-chip__title">{title}</span>
        {size === "cover" ? null : (
          <span className="mr-dt-chip__more">
            <MiroIcon name="expand" size={16} />
            <MiroIcon name="more" size={16} />
          </span>
        )}
      </div>
      <div className="mr-dt-panel">
        <div className="mr-dt__toolbar">
          {sync ? (
            <span className="mr-dt__sync" data-busy={sync === "syncing" || undefined}>
              <span className="mr-synced">
                <MiroIcon name="sync" size={14} />
                Synced
              </span>
              <span className="mr-synced mr-synced--busy">
                <Spinner size={12} />
                Syncing data
              </span>
            </span>
          ) : null}
          <span className="mr-viewbtn" data-target={targets ? "view-menu" : undefined} data-cursor={targets ? "pointer" : undefined} data-open={menu || undefined}>
            <MiroIcon name="layout" size={16} />
          </span>
          {(size === "wide" ? TOOLS_WIDE : TOOLS_SHORT).map((tool) => (
            <span key={tool} className="mr-dt__tool">
              <MiroIcon name={tool} size={16} />
            </span>
          ))}
          {size === "cover" ? null : (
            <Popover show={!!menu} origin="top left" className="mr-viewmenu" data-sync={sync ? true : undefined}>
              {VIEW_MENU.map((item, i) => (
                <span
                  key={item.label}
                  className="mr-viewmenu__item"
                  data-target={targets && item.view !== undefined ? `view-${VIEW_NAME[item.view]}` : undefined}
                  data-on={hover === i || undefined}
                >
                  <MiroIcon name={item.icon} size={16} />
                  <span className="mr-viewmenu__label">{item.label}</span>
                  {item.beta ? <span className="mr-viewmenu__beta">Beta</span> : null}
                  <span className="mr-viewmenu__radio" data-on={item.view === view || undefined} />
                </span>
              ))}
            </Popover>
          )}
        </div>
        <div className="mr-dt-panel__body">{children}</div>
      </div>
    </div>
  );
}

/** The table layout: one grid template for the header and every row. Records arrive one by one. */
function TableLayout({ rows, size }: { rows: number; size: Size }) {
  const wide = size === "wide";
  const recs = RECORDS;
  return (
    <div className="mr-grid" data-size={size}>
      <div className="mr-tr mr-tr--head">
        <span className="mr-td mr-td--num">#</span>
        <span className="mr-td">Task</span>
        {wide ? <span className="mr-td">Type</span> : null}
        <span className="mr-td">Status</span>
        {wide ? <span className="mr-td">Owner</span> : null}
        {wide ? <span className="mr-td">Due date</span> : null}
      </div>
      {recs.map((r, i) => (
        <div key={r.name} className="mr-tr mr-arrive" data-in={i < rows || undefined}>
          <span className="mr-td mr-td--num">{i + 1}</span>
          <span className="mr-td mr-td--name">
            <span className="mr-clip">{r.name}</span>
          </span>
          {wide ? (
            <span className="mr-td">
              <SelectChip chip={r.type} />
            </span>
          ) : null}
          <span className="mr-td">
            <Chip status={r.status} />
          </span>
          {wide ? (
            <span className="mr-td">
              <Avatar name={r.owner} size={20} />
              <span className="mr-clip">{r.owner}</span>
            </span>
          ) : null}
          {wide ? <span className="mr-td mr-td--date">{r.due}</span> : null}
        </div>
      ))}
      {wide ? (
        <div className="mr-add">
          <MiroIcon name="plus" size={16} />
          Add record
        </div>
      ) : null}
    </div>
  );
}

/** The kanban: a column per status. Narrow sizes show the first columns whole and fade the rest. */
function KanbanLayout({ size }: { size: Size }) {
  const cols = size === "cover" ? ORDER.slice(0, 2) : ORDER;
  return (
    <div className="mr-kanban" data-size={size}>
      {cols.map((status) => {
        const cards = RECORDS.filter((r) => r.status === status);
        return (
          <div key={status} className="mr-kcol">
            <div className="mr-kcol__head">
              <Chip status={status} />
              <span className="mr-kcol__count">{cards.length}</span>
            </div>
            {cards.map((r) => (
              <div key={r.name} className="mr-card" data-tone={STATUS[status].tone}>
                <span className="mr-card__title">{r.name}</span>
                <Avatar name={r.owner} size={20} />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

/* ---- the timeline ---- */

type Tick = { label: string; at: number };
type TlBar = { title: string; from: number; to: number; tone: Tone; jira?: string; target?: string };
type TlRow = { group: string; count: number } | TlBar;
type TlAxis = {
  /** Pixels per unit (a day on the plan, a month on the roadmap). */
  unit: number;
  /** Units in a band: every other band (week, or month) is shaded, as on the client. */
  grid: number;
  today: number;
  /** The scale's two rows: months over days, or the year over months. */
  majors: Tick[];
  minors: Tick[];
};

/** What a bar has room for, as the client drops what doesn't fit: the Jira mark and key first,
    then the mark; a bar with no room for its title leaves it to the sidebar. Widths are estimated
    at the bar's 13px type. */
function barParts(bar: TlBar, width: number) {
  const title = bar.title.length * 7;
  if (!bar.jira) return { mark: false, key: false, title: width >= title + 20 };
  const mark = 8 + 14 + 6;
  if (width >= mark + bar.jira.length * 8 + 6 + title + 10) return { mark: true, key: true, title: true };
  if (width >= mark + title + 10) return { mark: true, key: false, title: true };
  return { mark: false, key: false, title: true };
}

/**
 * The timeline layout. Every row is one element holding its title (in the sidebar, `side` px wide)
 * and its lane, so a title and its bar cannot drift apart; the scale and the Today row sit in the
 * same columns above. With no sidebar, a group's name sits at the start of its lane.
 */
function Timeline({ rows, axis, side, span, scale, count }: { rows: TlRow[]; axis: TlAxis; side: number; span: number; scale?: string; count?: string }) {
  const x = (v: number) => Math.round(v * axis.unit);
  /* A scale label shows whole or not at all: one that would run into the widget's edge is left out. */
  const whole = (t: Tick) => x(t.at) + (side ? 6 : 12) + t.label.length * 8 + 10 <= span;
  const vars = { "--side": `${side}px`, "--unit": `${axis.unit}px`, "--grid": `${axis.grid * axis.unit}px` } as CSSProperties;
  return (
    <div className="mr-tl" data-side={side > 0 || undefined} style={vars}>
      <div className="mr-tl__row mr-tl__row--scale">
        {side ? (
          <span className="mr-tl__title mr-tl__title--scale">
            <span>{scale}</span>
            <MiroIcon name="chevronDown" size={14} />
          </span>
        ) : null}
        <span className="mr-tl__lane">
          {axis.majors.filter(whole).map((t) => (
            <span key={t.label} className="mr-tl__major" style={{ left: x(t.at) }}>
              {t.label}
            </span>
          ))}
          {axis.minors.filter(whole).map((t) => (
            <span key={`${t.at}`} className="mr-tl__minor" style={{ left: x(t.at) }}>
              {t.label}
            </span>
          ))}
        </span>
      </div>
      <div className="mr-tl__row mr-tl__row--mile">
        {side ? (
          <span className="mr-tl__title mr-tl__title--count">
            <span>{count}</span>
          </span>
        ) : null}
        <span className="mr-tl__lane">
          <span className="mr-tl__today" style={{ left: x(axis.today) }}>
            <i />
            Today
          </span>
        </span>
      </div>
      {rows.map((row) =>
        "group" in row ? (
          <div key={row.group} className="mr-tl__row mr-tl__row--group">
            {side ? (
              <span className="mr-tl__title">
                <MiroIcon name="chevronDown" size={14} />
                <span>{row.group}</span>
                <span className="mr-tl__gcount">{row.count}</span>
              </span>
            ) : null}
            <span className="mr-tl__lane">
              {side ? null : (
                <span className="mr-tl__glabel">
                  <MiroIcon name="chevronDown" size={14} />
                  {row.group}
                  <span className="mr-tl__gcount">{row.count}</span>
                </span>
              )}
            </span>
          </div>
        ) : (
          <div key={row.title} className="mr-tl__row">
            {side ? (
              <span className="mr-tl__title">
                <span className="mr-clip">{row.title}</span>
              </span>
            ) : null}
            <span className="mr-tl__lane">
              <TimelineBar bar={row} left={x(row.from)} width={x(row.to) - x(row.from)} />
            </span>
          </div>
        ),
      )}
      <div className="mr-tl__row mr-tl__row--rest">
        {side ? <span className="mr-tl__title" /> : null}
        <span className="mr-tl__lane" />
      </div>
      <span className="mr-tl__now" style={{ left: side + x(axis.today) }} />
    </div>
  );
}

function TimelineBar({ bar, left, width }: { bar: TlBar; left: number; width: number }) {
  const parts = barParts(bar, width);
  return (
    <span className="mr-bar" data-tone={bar.tone} data-target={bar.target} style={{ left, width }}>
      {parts.mark ? <JiraMark size={14} /> : null}
      {parts.key ? <span className="mr-bar__key">{bar.jira}</span> : null}
      {parts.title ? <span className="mr-bar__label">{bar.title}</span> : null}
    </span>
  );
}

/* The plan's scale: weeks from Mon 14 September 2026, a number on each Monday. Today is Wed 7 October. */
const PLAN_MONDAYS = [14, 21, 28, 5, 12, 19, 26, 2, 9];
const planAxis = (unit: number, short?: boolean): TlAxis => ({
  unit,
  grid: 7,
  today: 23.5,
  majors: [
    { label: short ? "Sep" : "September", at: 0 },
    { label: short ? "Oct" : "October", at: 17 },
    { label: short ? "Nov" : "November", at: 48 },
  ],
  minors: PLAN_MONDAYS.map((label, i) => ({ label: `${label}`, at: i * 7 })),
});
const PLAN_ROWS: TlRow[] = RECORDS.map((r) => ({ title: r.name, from: r.from, to: r.to + 1, tone: STATUS[r.status].tone }));

/* The card has room for three: the three that start first, which its shorter scale shows whole. */
const PLAN_EARLIEST = [...RECORDS].sort((a, b) => a.from - b.from).slice(0, 3).map((r) => PLAN_ROWS[RECORDS.indexOf(r)]!);

/** The plan: the same records in the layout `view`, in a body of one size so a switch moves nothing. */
function DataTable({ view, rows, size = "wide", targets, menu, hover }: { view: View; rows: number; size?: Size; targets?: boolean; menu?: boolean; hover?: number }) {
  const wide = size === "wide";
  /* The sidebar's width, the lane's, and a day's: the two widths make the widget's. */
  const [side, span, day] = wide ? [168, 456, 7] : size === "compact" ? [120, 210, 3.5] : [124, 148, 4];
  return (
    <Widget title="Q3 plan" view={view} size={size} targets={targets} menu={menu} hover={hover}>
      <div className="mr-view" data-on={view === 0 || undefined}>
        <TableLayout rows={rows} size={size} />
      </div>
      <div className="mr-view" data-on={view === 1 || undefined} data-crop={size === "compact" || undefined}>
        <KanbanLayout size={size} />
      </div>
      <div className="mr-view" data-on={view === 2 || undefined}>
        <Timeline
          rows={size === "cover" ? PLAN_EARLIEST : PLAN_ROWS}
          axis={planAxis(day, !wide)}
          side={side}
          span={span}
          scale="Weeks"
          count={`${RECORDS.length} records`}
        />
      </div>
    </Widget>
  );
}

/* ------------------------------------------------------------------------------------------------
 * 1. Stickies to structure (the hero).
 * --------------------------------------------------------------------------------------------- */

type HS = {
  marquee: Rect | null;
  hot: boolean[];
  selected: boolean;
  ctx: boolean;
  menu: boolean;
  hover: number;
  busy: boolean;
  table: boolean;
  rows: number;
  view: View;
  viewMenu: boolean;
  viewHover: number;
};
const NONE = RECORDS.map(() => false);
const H0: HS = { marquee: null, hot: NONE, selected: false, ctx: false, menu: false, hover: -1, busy: false, table: false, rows: 0, view: 0, viewMenu: false, viewHover: -1 };
/* The poster: the table beside the stickies it came from. */
const HDONE: HS = { ...H0, table: true, rows: RECORDS.length };

/** The selection's context toolbar for stickies: colour, text, then Miro AI, then more. */
function ContextToolbar({ s }: { s: HS }) {
  return (
    <div className="mr-panel mr-ctx" data-show={s.ctx || undefined}>
      <span className="mr-ctx__btn" aria-hidden>
        <span className="mr-ctx__swatch" />
      </span>
      <span className="mr-ctx__btn mr-ctx__text">Aa</span>
      <span className="mr-ctx__sep" />
      <span className="mr-ai" data-target="ai" data-cursor="pointer" data-open={s.menu || undefined} data-busy={s.busy || undefined}>
        <MiroAIGlyph size={24} />
      </span>
      <span className="mr-ctx__btn">
        <MiroIcon name="more" size={18} style={{ rotate: "90deg" }} />
      </span>
    </div>
  );
}

const AI_ITEMS: { category?: string; icon: MiroIconName; label: string; target?: string }[] = [
  { category: "Create", icon: "table", label: "Turn into table", target: "ai-table" },
  { icon: "slides", label: "Create slides" },
  { category: "Adjust", icon: "stickies", label: "Cluster by keywords" },
];

/** The Miro AI menu under the toolbar's button: its title, then its actions by category. */
function AIMenu({ s }: { s: HS }) {
  return (
    <Popover show={s.menu} origin="top left" className="mr-aimenu">
      <div className="mr-aimenu__title">Miro AI</div>
      {AI_ITEMS.map((item, i) => (
        <div key={item.label}>
          {item.category ? <div className="mr-aimenu__cat">{item.category}</div> : null}
          <div className="mr-aimenu__item" data-target={item.target} data-on={s.hover === i || undefined}>
            <span className="mr-aimenu__icon" data-green={item.icon === "table" || undefined}>
              <MiroIcon name={item.icon} size={16} />
            </span>
            {item.label}
          </div>
        </div>
      ))}
    </Popover>
  );
}

function Stickies({ s }: { s: HS }) {
  return (
    <div className="mr-stickies" data-selected={s.selected || undefined}>
      {RECORDS.map((r, i) => (
        <span key={r.name} className="mr-sticky" data-target={`sticky-${i}`} data-hot={s.hot[i] || undefined} style={{ background: r.fill }}>
          <span className="mr-sticky__text">{r.name}</span>
        </span>
      ))}
    </div>
  );
}

/** The blue selection round the stickies, with its four corner handles. */
function Selection({ show }: { show: boolean }) {
  return (
    <span className="mr-selection" data-show={show || undefined} aria-hidden>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

/* The pointer rests on empty board under the stickies; on phones, beside the widget's chip. */
const HERO_REST = { x: 256, y: 598 };
const HERO_REST_COMPACT = { at: "rest", x: 0.5, y: 0.5 };
/* How far outside the stickies the marquee starts and ends. */
const MARQUEE_PAD = 16;

const intersects = (a: Rect, b: Rect) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** Open the layout menu from the toolbar's view button, point at a layout, choose it. */
async function pick(a: Act<HS>, view: View) {
  await a.click({ at: "view-menu", x: 0.5, y: 0.6 });
  await a.set({ viewMenu: true });
  await a.wait(260);
  await a.move({ at: `view-${VIEW_NAME[view]}`, x: 0.5, y: 0.55 }, { duration: 380 });
  a.put({ viewHover: VIEW_MENU.findIndex((item) => item.view === view) });
  await a.wait(220);
  await a.click();
  await a.set({ view, viewMenu: false, viewHover: -1 });
}

async function heroScript(a: Act<HS>) {
  const rest = a.layout === "compact" ? HERO_REST_COMPACT : HERO_REST;
  if (a.layout === "compact") {
    await a.wait(1000);
    for (const view of [1, 2, 0] as View[]) {
      a.mark(VIEW_NAME[view]!);
      await pick(a, view);
      await a.move(rest, { duration: 600 });
      await a.wait(view === 0 ? 1000 : 1400);
    }
    return;
  }
  await a.wait(700);

  // 1. A marquee round the stickies, from just outside one corner of the group to just outside
  //    the other: each lights up as it's caught, then the group is selected and its toolbar comes up.
  a.mark("select");
  const stickies = RECORDS.map((_, i) => a.rect(`sticky-${i}`, { layout: true }));
  const left = Math.min(...stickies.map((r) => r.x));
  const top = Math.min(...stickies.map((r) => r.y));
  const right = Math.max(...stickies.map((r) => r.x + r.width));
  const bottom = Math.max(...stickies.map((r) => r.y + r.height));
  const from = { x: Math.round(left - MARQUEE_PAD), y: Math.round(top - MARQUEE_PAD) };
  const to = { x: Math.round(right + MARQUEE_PAD), y: Math.round(bottom + MARQUEE_PAD) };
  await a.move(from, { duration: 700 });
  await a.drag(
    to,
    (p) => {
      const box = { x: Math.round(Math.min(p.x, from.x)), y: Math.round(Math.min(p.y, from.y)), width: Math.round(Math.abs(p.x - from.x)), height: Math.round(Math.abs(p.y - from.y)) };
      a.put({ marquee: box, hot: stickies.map((r) => intersects(box, r)) });
    },
    { duration: 1100, cursor: "preserve" },
  );
  await a.set({ marquee: null, hot: NONE, selected: true, ctx: true });
  await a.wait(500);

  // 2. Miro AI, then Turn into table.
  a.mark("menu");
  await a.click({ at: "ai", x: 0.5, y: 0.75 });
  await a.set({ menu: true });
  await a.wait(500);
  await a.move({ at: "ai-table", x: 0.82, y: 0.55 });
  a.put({ hover: 0 });
  await a.wait(300);
  await a.click();
  await a.set({ menu: false, hover: -1, busy: true });
  await a.move(HERO_REST, { duration: 900 });

  // 3. The table lands beside the stickies, its records arriving in order; the stickies stay, and
  //    their selection and its toolbar fade where they are.
  a.mark("table");
  await a.wait(300);
  await a.set({ busy: false, table: true, selected: false, ctx: false });
  await a.wait(450);
  for (let i = 1; i <= RECORDS.length; i++) {
    a.put({ rows: i });
    await a.wait(90);
  }
  await a.wait(1300);

  // 4. The same records as a kanban and on a timeline, then back to the table.
  a.mark("kanban");
  await pick(a, 1);
  await a.move(HERO_REST, { duration: 700 });
  await a.wait(1400);
  a.mark("timeline");
  await pick(a, 2);
  await a.move(HERO_REST, { duration: 700 });
  await a.wait(1400);
  a.mark("back");
  await pick(a, 0);
  await a.move(HERO_REST, { duration: 700 });
  await a.wait(900);

  // 5. Undo takes the table away; the stickies are where they were.
  a.mark("undo");
  await a.key("cmd+z");
  await a.set({ table: false });
  await a.wait(500);
  await a.snap({ rows: 0, view: 0, viewMenu: false, viewHover: -1 }, "table");
  await a.wait(700);
}

function HeroBoard({ poster, still }: { poster: HS; still?: boolean }) {
  return (
    <Stage<HS>
      width={1120}
      height={640}
      compact={{ below: 640, width: 358, height: 417 }}
      initial={H0}
      poster={poster}
      accent="#3859FF"
      script={still ? undefined : heroScript}
      cursor={still ? undefined : { at: { wide: HERO_REST, compact: HERO_REST_COMPACT } }}
      fill
      className="scene mr"
    >
      {(s, _rect, layout) =>
        layout === "compact" ? (
          <div className="mr-ground">
            <DataTable view={s.view} rows={RECORDS.length} size="compact" targets menu={s.viewMenu} hover={s.viewHover} />
            <span className="mr-rest" data-target="rest" />
          </div>
        ) : (
          <>
            <Window url="miro.com/app/board/q3-planning" className="mr-window">
              <Board title="Q3 planning" people={["Priya", "Tom", "Ana"]}>
                <div className="mr-place mr-appear" data-show={s.table || undefined} style={{ left: 326, top: 96 }}>
                  <DataTable view={s.view} rows={s.rows} targets menu={s.viewMenu} hover={s.viewHover} />
                </div>
                <Stickies s={s} />
                <Selection show={s.selected} />
                <div className="mr-place mr-place--ctx">
                  <ContextToolbar s={s} />
                  <AIMenu s={s} />
                </div>
              </Board>
            </Window>
            <span className="mr-marquee" data-show={s.marquee ? true : undefined} style={s.marquee ? { left: s.marquee.x, top: s.marquee.y, width: s.marquee.width, height: s.marquee.height } : undefined} />
          </>
        )
      }
    </Stage>
  );
}

function Hero({ still }: SceneProps) {
  return <HeroBoard poster={HDONE} still={still} />;
}

/** The card: the table hung from the top-right corner, its layouts switching while hovered. */
async function coverScript(a: Act<HS>) {
  await a.wait(300);
  await a.set({ view: 1 });
  await a.wait(1600);
  await a.set({ view: 2 });
  await a.wait(1800);
}

function CoverCard({ poster, still }: { poster: HS; still?: boolean }) {
  return (
    <Stage<HS> width={440} height={550} initial={HDONE} poster={poster} accent="#3859FF" script={still ? undefined : coverScript} play="hover" className="scene mr">
      {(s) => (
        <div className="mr-cover" data-crop>
          <DataTable view={s.view} rows={RECORDS.length} size="cover" />
        </div>
      )}
    </Stage>
  );
}

function Cover({ still }: SceneProps) {
  return <CoverCard poster={HDONE} still={still} />;
}

/* ------------------------------------------------------------------------------------------------
 * 2. Roadmapping, Jira in: a ticket slips in Jira, and the board shows it.
 * --------------------------------------------------------------------------------------------- */

/** A date on the roadmap, in months from 1 July 2026. */
const M = (month: number, day: number) => month + (day - 1) / 31;

type Issue = { key: string; title: string; from: number; to: number; focus?: boolean };
const TEAMS: { name: string; tone: Tone; issues: Issue[] }[] = [
  {
    name: "Platform",
    tone: "cyan",
    issues: [
      { key: "PLT-90", title: "Fraud rules v2", from: M(0, 20), to: M(3, 9) },
      { key: "PLT-71", title: "Ledger service split", from: M(1, 5), to: M(4, 20), focus: true },
      { key: "PLT-88", title: "3DS2 migration", from: M(3, 1), to: M(5, 31) },
    ],
  },
  {
    name: "Checkout",
    tone: "violet",
    issues: [
      { key: "PAY-151", title: "Apple Pay in NL", from: M(0, 1), to: M(2, 25) },
      { key: "PAY-142", title: "Checkout redesign", from: M(0, 13), to: M(3, 16) },
      { key: "PAY-174", title: "Merchant dashboard v1", from: M(1, 10), to: M(4, 27) },
    ],
  },
];
const ROAD_MONTHS = ["July", "August", "September", "October", "November", "December"];
/* Tue 10 November. */
const ROAD_TODAY = M(4, 10);
/* PLT-71 slips in Jira two weeks, from 20 November to 4 December. */
const SLIPPED = M(5, 4);
const DUE = ["Nov 20", "Dec 4"];

type RS = { jira: boolean; syncing: boolean; synced: boolean };
const R0: RS = { jira: false, syncing: false, synced: false };
const RDONE: RS = { jira: true, syncing: false, synced: true };

const roadAxis = (unit: number, short?: boolean): TlAxis => ({
  unit,
  grid: 1,
  today: ROAD_TODAY,
  majors: [{ label: "2026", at: 0 }],
  minors: ROAD_MONTHS.map((label, i) => ({ label: short ? label.slice(0, 3) : label, at: i })),
});

const roadRows = (teams: typeof TEAMS, slipped: boolean): TlRow[] =>
  teams.flatMap((team) => [
    { group: team.name, count: team.issues.length },
    ...team.issues.map((issue) => ({ title: issue.title, jira: issue.key, from: issue.from, to: issue.focus && slipped ? SLIPPED : issue.to, tone: team.tone, target: issue.focus ? "focus-bar" : undefined })),
  ]);

/** The Jira-synced roadmap: the same widget, on its timeline, grouped by team. */
function Roadmap({ s, size = "wide" }: { s: RS; size?: Size }) {
  const wide = size === "wide";
  return (
    <Widget title="Payments H2 roadmap" view={2} size={size} sync={s.syncing ? "syncing" : "synced"} className="mr-dtw--road">
      <Timeline rows={roadRows(wide ? TEAMS : TEAMS.slice(0, 1), s.synced)} axis={roadAxis(wide ? 80 : 55, !wide)} side={wide ? 168 : 0} span={wide ? 496 : 330} scale="Months" count="6 records" />
    </Widget>
  );
}

/** A Jira card on the board: Miro's card shell, the issue's fields from Jira inside. */
function JiraCard({ issue, title, owner, status, due }: { issue: string; title: string; owner?: string; status: ReactNode; due?: ReactNode }) {
  return (
    <div className="mr-jcard" data-target={`jira-${issue}`}>
      <div className="mr-jcard__top">
        <JiraMark size={16} />
        <span className="mr-jcard__key">{issue}</span>
        {owner ? <Avatar name={owner} size={22} /> : null}
      </div>
      <span className="mr-jcard__title">{title}</span>
      <div className="mr-jcard__meta">
        {status}
        {due ? (
          <span className="mr-jcard__due">
            <MiroIcon name="calendar" size={16} />
            {due}
          </span>
        ) : null}
      </div>
    </div>
  );
}

const jiraStatus = (label: string, tone: Tone) => (
  <span className="mr-chip" data-tone={tone}>
    {label}
  </span>
);

/** Nothing is pointed at: the change comes in from Jira, the card shows it, then the table syncs. */
async function roadScript(a: Act<RS>) {
  await a.wait(1400);
  a.mark("jira");
  await a.set({ jira: true });
  await a.wait(1100);
  a.mark("sync");
  await a.set({ syncing: true });
  await a.wait(1200);
  a.mark("synced");
  await a.set({ syncing: false, synced: true });
  await a.wait(2600);
}

function RoadmapBoard({ poster, still }: { poster: RS; still?: boolean }) {
  return (
    <Stage<RS>
      width={1120}
      height={640}
      compact={{ below: 640, width: 358, height: 480 }}
      initial={R0}
      poster={poster}
      accent="#3859FF"
      script={still ? undefined : roadScript}
      play="once"
      fill
      className="scene mr"
    >
      {(s, _rect, layout) => {
        const card = (
          <JiraCard issue="PLT-71" title="Ledger service split" owner="Sven" status={jiraStatus("In Progress", "cyan")} due={<Roll align="start">{DUE[s.jira ? 1 : 0]!}</Roll>} />
        );
        return layout === "compact" ? (
          <div className="mr-ground">
            <Roadmap s={s} size="compact" />
            {card}
          </div>
        ) : (
          <Window url="miro.com/app/board/h2-portfolio-roadmap" className="mr-window">
            <Board title="H2 portfolio roadmap" people={["Sven", "Priya", "Marco", "Ana"]}>
              <div className="mr-place" style={{ left: 76, top: 64 }}>
                <Roadmap s={s} />
              </div>
              <div className="mr-place" style={{ left: 764, top: 270 }}>
                {card}
              </div>
            </Board>
          </Window>
        );
      }}
    </Stage>
  );
}

function RoadmapScene({ still }: SceneProps) {
  return <RoadmapBoard poster={RDONE} still={still} />;
}

/* ------------------------------------------------------------------------------------------------
 * 3. Customer journey mapping: the onboarding workshop's journey map, the research it came from
 *    beside it. The map is Miro's newer journey layout (mds, journey-connection-line-hui): lanes
 *    coloured by lane in Fluoro hues, bare phase and step headers, kanban cards, a storyboard lane,
 *    a five-row sentiment lane and connection lines between cards. Built at its true geometry
 *    (a 200px rail, 260px steps, a 12px gap) on a board zoomed out to Z.
 * --------------------------------------------------------------------------------------------- */

type Hue = "yellow" | "blue" | "red" | "green" | "gray";
type JCard = { title: string; id?: string; jira?: string };
type JLane = { name: string; hue: Hue; cover?: boolean; cards: (JCard | null)[] };

/* One step per phase; a reading is 1 (Delighted) to 5 (Frustrated). */
const J_STEPS: { phase: string; title: string; reading: 1 | 2 | 3 | 4 | 5 }[] = [
  { phase: "Discover", title: "Hears about us", reading: 2 },
  { phase: "Sign up", title: "Creates an account", reading: 3 },
  { phase: "Set up", title: "Verifies the business", reading: 5 },
  { phase: "Invite team", title: "Invites the team", reading: 4 },
];
const J_LANES: JLane[] = [
  {
    name: "Actions",
    hue: "yellow",
    cover: true,
    cards: [{ title: "Reads a partner review" }, { title: "Signs up with work email", id: "signup" }, { title: "Fills in company details" }, { title: "Invites finance lead" }],
  },
  { name: "Touchpoints", hue: "blue", cards: [{ title: "Partner review site" }, null, { title: "Business details form" }, { title: "Invite email" }] },
  {
    name: "Pain points",
    hue: "red",
    cards: [null, { title: "Has to verify twice", id: "verify" }, { title: "Long KYC form", id: "kyc", jira: "PAY-231" }, { title: "Can’t find the invite link" }],
  },
  { name: "Opportunities", hue: "green", cards: [null, null, { title: "Save the form, finish later", id: "later" }, { title: "Invite from the share menu" }] },
];
/* The five readings, happiest first, and the tone each paints the curve with. */
const FACES = ["🤩", "🙂", "😐", "🙁", "😠"];
const TONE = (reading: number) => (reading <= 2 ? "#8bcb20" : reading === 3 ? "#feca00" : "#ff8b8d");

const J_STEP = 260;
const J_GAP = 12;
const J_ROW = 36;
/** Half a 28px face plus 4px of air: how far short of each face the curve stops. */
const J_CURVE_GAP = 18;

/** The sentiment lane: five dashed rows, a face per step, the curve between them. */
function SentimentLane({ steps }: { steps: typeof J_STEPS }) {
  const width = steps.length * J_STEP + (steps.length - 1) * J_GAP;
  const x = (i: number) => i * (J_STEP + J_GAP) + J_STEP / 2;
  const y = (reading: number) => (reading - 0.5) * J_ROW;
  return (
    <div className="mr-jx__chart" style={{ width }}>
      {[1, 2, 3, 4, 5].map((r) => (
        <span key={r} className="mr-jx__rule" style={{ top: y(r) }} />
      ))}
      <svg className="mr-jx__curve" width={width} height={5 * J_ROW} aria-hidden>
        <defs>
          {steps.slice(0, -1).map((st, i) => (
            <linearGradient key={i} id={`mr-jx-${steps.length}-${i}`} x1={x(i)} x2={x(i + 1)} y1="0" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor={TONE(st.reading)} />
              <stop offset="1" stopColor={TONE(steps[i + 1]!.reading)} />
            </linearGradient>
          ))}
        </defs>
        {steps.slice(0, -1).map((st, i) => {
          const from = { x: x(i), y: y(st.reading) };
          const to = { x: x(i + 1), y: y(steps[i + 1]!.reading) };
          const mid = (from.x + to.x) / 2;
          return (
            <path
              key={i}
              d={`M ${from.x + J_CURVE_GAP} ${from.y} C ${mid} ${from.y}, ${mid} ${to.y}, ${to.x - J_CURVE_GAP} ${to.y}`}
              stroke={`url(#mr-jx-${steps.length}-${i})`}
            />
          );
        })}
      </svg>
      {steps.map((st, i) => (
        <span key={st.title} className="mr-jx__face" style={{ left: x(i), top: y(st.reading) }}>
          {FACES[st.reading - 1]}
        </span>
      ))}
    </div>
  );
}

/** A journey card: the kanban card, in its lane's hue, with a cover frame in a storyboard lane. */
function JourneyCard({ card, cover }: { card: JCard; cover?: boolean }) {
  return (
    <div className="mr-jx__card" data-target={card.id ? `jx-${card.id}` : undefined}>
      {cover ? <span className="mr-jx__cover" /> : null}
      <div className="mr-jx__card-body">
        <span className="mr-jx__card-title">{card.title}</span>
        {card.jira ? (
          <span className="mr-jx__tag" data-target="jx-jira">
            <JiraMark size={16} />
            {card.jira}
          </span>
        ) : null}
      </div>
    </div>
  );
}

const CONTROLS: (MiroIconName | "dot")[] = ["lanes", "filter", "sortBy", "sliders", "dot", "fields", "insert", "dot", "search"];

/** The journey widget: its format chip (the format's glyph and the widget's name), then the panel
    with its view controls and the grid. */
function JourneyWidget({ title = "Merchant onboarding journey", steps = J_STEPS, lanes = J_LANES, columns }: { title?: string; steps?: typeof J_STEPS; lanes?: JLane[]; columns?: number[] }) {
  const cols = columns ?? steps.map((_, i) => i);
  const shown = cols.map((i) => steps[i]!);
  const grid = { "--steps": shown.length } as CSSProperties;
  return (
    <div className="mr-jx">
      <div className="mr-jx__chip">
        <span className="mr-jx__format">
          <JourneyGlyph />
        </span>
        <span className="mr-jx__chip-name">{title}</span>
        <MiroIcon name="expand" size={20} />
        <MiroIcon name="more" size={20} />
      </div>
      <div className="mr-jx__panel">
        <div className="mr-jx__controls" aria-hidden>
          {CONTROLS.map((c, i) => (c === "dot" ? <i key={i} /> : <MiroIcon key={i} name={c} size={16} />))}
        </div>
        <div className="mr-jx__grid" style={grid}>
          <div className="mr-jx__row mr-jx__row--phase">
            <span className="mr-jx__rail-head">
              <MiroIcon name="chevronLeft" size={16} />
              Phase
            </span>
            {shown.map((st) => (
              <span key={st.phase} className="mr-jx__head mr-jx__head--phase">
                {st.phase}
              </span>
            ))}
          </div>
          <div className="mr-jx__row mr-jx__row--step">
            <span className="mr-jx__rail-head mr-jx__rail-head--step">Step</span>
            {shown.map((st) => (
              <span key={st.title} className="mr-jx__head">
                {st.title}
              </span>
            ))}
          </div>
          {lanes.map((lane) => (
            <div key={lane.name} className="mr-jx__lane" data-hue={lane.hue}>
              <span className="mr-jx__rail">
                <span className="mr-jx__chevron">
                  <MiroIcon name="chevronDown" size={16} />
                </span>
                <span className="mr-jx__lane-tag">{lane.name}</span>
              </span>
              {cols.map((i) => {
                const card = lane.cards[i];
                return <span key={i} className="mr-jx__cell">{card ? <JourneyCard card={card} cover={lane.cover} /> : null}</span>;
              })}
            </div>
          ))}
          <div className="mr-jx__lane mr-jx__lane--sentiment" data-hue="gray">
            <span className="mr-jx__rail">
              <span className="mr-jx__chevron">
                <MiroIcon name="chevronDown" size={16} />
              </span>
              <span className="mr-jx__lane-tag">Sentiment</span>
            </span>
            <SentimentLane steps={shown} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** The journey format's own glyph, a folded map (mds JourneyFormatIcon), in the format green. */
function JourneyGlyph() {
  return (
    <svg width="20" height="20" viewBox="0 0 16 16" aria-hidden>
      <path
        fill="currentColor"
        d="M6.21098 2.03455L10 3.29757L13.7891 2.03455L14.6667 2.66671V12.3334L14.2566 12.9486L10.2566 14.6153H9.74353L6.00004 13.0554L2.25655 14.6153L1.33337 14V4.00004L1.7891 3.36788L5.7891 2.03455H6.21098ZM2.66671 4.47986V13L5.33337 11.8887V3.59119L2.66671 4.47986ZM6.66671 11.8887L9.33337 13V4.47986L6.66671 3.59119V11.8887ZM10.6667 4.47986V13L13.3334 11.8887V3.59119L10.6667 4.47986Z"
      />
    </svg>
  );
}

/** Connection lines between cards: gray, 1.5px at the board's zoom, an open arrow at the end,
    dashed with a label when they say why. Drawn card edge to card edge, over the board. */
function JourneyLines({ rect, z, lines }: { rect: (name: string) => Rect; z: number; lines: { from: string; to: string; label?: string }[] }) {
  const k = z;
  return (
    <svg className="mr-jx__lines" aria-hidden>
      {lines.map(({ from, to, label }) => {
        const a = rect(`jx-${from}`);
        const b = rect(`jx-${to}`);
        if (!a.width || !b.width) return null;
        const x = Math.round(a.x + a.width / 2);
        const y1 = a.y + a.height;
        const y2 = b.y;
        const mid = (y1 + y2) / 2;
        return (
          <g key={`${from}-${to}`}>
            <path d={`M ${x} ${y1} L ${x} ${y2 - 0.75 * k}`} strokeWidth={1.5 * k} strokeDasharray={label ? `${6 * k} ${4 * k}` : undefined} />
            <path d={`M ${x - 3.5 * k} ${y2 - 7.25 * k} L ${x} ${y2 - 0.75 * k} L ${x + 3.5 * k} ${y2 - 7.25 * k}`} strokeWidth={1.5 * k} />
            {label ? (
              <text x={x + 8 * k} y={mid} style={{ fontSize: 14 * k }}>
                {label}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

/** A teammate's cursor on the board, with their name. */
function Peer({ name, x, y }: { name: string; x: number; y: number }) {
  return (
    <span className="mr-peer" style={{ left: x, top: y }}>
      <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden>
        <path d="M1.5 1.5v13.2l3.6-3.3 2.4 5.4 2.4-1-2.4-5.3h5.1Z" fill="currentColor" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
      <span className="mr-peer__flag">{name}</span>
    </span>
  );
}

/** The workshop's research, in a column beside the map: a doc, the quotes on stickies and a
    number, which stays here as research rather than being wired into the map. */
function Research() {
  return (
    <div className="mr-jx-research">
      <div className="mr-doc">
        <span className="mr-doc__title">Interview synthesis</span>
        <span className="mr-doc__meta">8 merchant interviews</span>
        <span className="mr-doc__lines" aria-hidden>
          {[128, 120, 96, 0, 112, 80].map((w, i) => (w ? <span key={i} style={{ width: w }} /> : <i key={i} />))}
        </span>
      </div>
      <div className="mr-jx-quotes">
        <span className="mr-sticky mr-sticky--quote" style={{ background: "#FFD2F2" }}>
          “Has to verify twice”
        </span>
        <span className="mr-sticky mr-sticky--quote" style={{ background: "#FFF79E" }}>
          “Long KYC form”
        </span>
        <span className="mr-sticky mr-sticky--quote" style={{ background: "#FFD2F2" }}>
          “Can’t find the invite link”
        </span>
      </div>
      <div className="mr-stat">
        <span className="mr-stat__num">62%</span>
        <span className="mr-stat__label">drop off before inviting a teammate</span>
      </div>
    </div>
  );
}

/* The board's zoom, wide and on phones. */
const Z = 0.75;
const Z_PHONE = 0.8;
const LINES = [
  { from: "signup", to: "verify", label: "Causing" },
  { from: "kyc", to: "later" },
];

function JourneyScene() {
  return (
    <Stage width={1240} height={882} compact={{ below: 640, width: 358, height: 640 }} initial={{}} accent="#3859FF" fill className="scene mr mr-jx-stage">
      {(_s, rect, layout) => {
        const kyc = rect("jx-kyc");
        return layout === "compact" ? (
          <div className="mr-ground">
            <div className="mr-jx-canvas mr-jx-canvas--phone" style={{ "--z": Z_PHONE } as CSSProperties}>
              <JourneyWidget columns={[2]} lanes={J_LANES.filter((l) => l.name !== "Touchpoints")} />
            </div>
            <JourneyLines rect={rect} z={Z_PHONE} lines={LINES.slice(1)} />
          </div>
        ) : (
          <div className="mr-jx-board">
            <Board title="Onboarding workshop" people={["Ana", "Priya", "Tom"]}>
              <div className="mr-jx-canvas" style={{ "--z": Z } as CSSProperties}>
                <Research />
                <div className="mr-jx-place">
                  <JourneyWidget />
                </div>
              </div>
            </Board>
            <JourneyLines rect={rect} z={Z} lines={LINES} />
            {kyc.width ? <Peer name="Ana" x={kyc.x + kyc.width * 0.74} y={kyc.y + kyc.height * 0.62} /> : null}
          </div>
        );
      }}
    </Stage>
  );
}

/* ------------------------------------------------------------------------------------------------
 * 4. Agents on the board: the Q3 plan as a Kanban, with a teammate and a Sidekick working in it at
 *    the same time. Each moves a card by hand; the Sidekick then adds a record. Nobody here is the
 *    viewer: these are the others' cursors, so no menus open and nothing is pointed at by "you".
 *
 *    The cursors are Miro's: a 12px arrow and a 20px name
 *    pill at 9, 14 from its tip. A person's are in their colour; an AI's arrow is the blue to pink
 *    gradient, its pill white with the gradient as a 1px edge and the sparks before its name.
 * --------------------------------------------------------------------------------------------- */

type AKCard = { name: string; owner: string };
const AK_NEW = RECORDS.length;
const AK_CARDS: AKCard[] = [...RECORDS.map((r) => ({ name: r.name, owner: r.owner })), { name: "Dispute alerts", owner: "Marco" }];
/* Titles that take two lines in the wide design's columns. */
const AK_TALL = new Set(["Apple Pay in NL", "3DS2 migration", "Checkout copy"]);
const AK_COLS0: number[][] = ORDER.map((status) => RECORDS.flatMap((r, i) => (r.status === status ? [i] : [])));
const INVOICE = RECORDS.findIndex((r) => r.name === "Invoice export");
const THREEDS = RECORDS.findIndex((r) => r.name === "3DS2 migration");

type AKGeo = { pad: number; col: number; gap: number; card: number; short: number; tall: number };
/* The wide Kanban's own columns: five in 624px less its padding and gaps. */
const AK_WIDE: AKGeo = { pad: 8, col: 116.8, gap: 6, card: 108.8, short: 75, tall: 92 };
const AK_COMPACT: AKGeo = { pad: 8, col: 136, gap: 8, card: 128, short: 75, tall: 75 };
/* A column's own padding and header, above its first card; the gap between cards. */
const AK_HEAD = 8 + 34 + 6;
const AK_GAP = 6;

type Box = { x: number; y: number; w: number; h: number; col: number };
/** Where every card sits, from the columns' lists alone: a move is a change of list. */
function akLayout(cols: number[][], g: AKGeo) {
  const boxes = new Map<number, Box>();
  const heights = cols.map((ids, c) => {
    let y = g.pad + AK_HEAD;
    for (const id of ids) {
      const h = AK_TALL.has(AK_CARDS[id]!.name) ? g.tall : g.short;
      boxes.set(id, { x: g.pad + c * (g.col + g.gap) + (g.col - g.card) / 2, y, w: g.card, h, col: c });
      y += h + AK_GAP;
    }
    return ids.length ? y - AK_GAP + 4 - g.pad : AK_HEAD - 6 + 4;
  });
  return { boxes, heights };
}

type Pt = { x: number; y: number };
type AS = {
  /** Each card has left for In progress (on a phone only Priya's does: At risk is off the edge). */
  movedP: boolean;
  movedS: boolean;
  /** The card in each hand. */
  heldP: boolean;
  heldS: boolean;
  /** The Sidekick's new record: its column makes room, then it arrives. */
  room: boolean;
  added: boolean;
  p: "rest" | "card" | "aside" | "look";
  s: "rest" | "card" | "slot" | "done";
};
const A0: AS = { movedP: false, movedS: false, heldP: false, heldS: false, room: false, added: false, p: "rest", s: "rest" };
/* The poster: both cards in In progress, the Sidekick beside the record it added. */
const ADONE: AS = { movedP: true, movedS: true, heldP: false, heldS: false, room: true, added: true, p: "look", s: "done" };

const moveCard = (cols: number[][], id: number, to: number) => cols.map((ids, c) => (c === to ? [...ids.filter((i) => i !== id), id] : ids.filter((i) => i !== id)));
/** The columns' lists for a state. */
function akCols(s: AS, compact: boolean) {
  let cols = AK_COLS0;
  if (s.movedP) cols = moveCard(cols, INVOICE, 1);
  if (s.movedS && !compact) cols = moveCard(cols, THREEDS, 1);
  if (s.room) cols = cols.map((ids, c) => (c === 0 ? [...ids, AK_NEW] : ids));
  return cols;
}

/* Where a hand holds a card: clear of its title, beside its owner. */
const GRIP = { x: 0.72, y: 0.62 };
const grip = (b: Box): Pt => ({ x: b.x + b.w * GRIP.x, y: b.y + b.h * GRIP.y });
const under = (b: Box, dx: number): Pt => ({ x: b.x + b.w * dx, y: b.y + b.h + 22 });

/** The two cursors' tips, in the kanban's own coordinates. */
function akPeers(s: AS, g: AKGeo, compact: boolean) {
  const { boxes } = akLayout(akCols(s, compact), g);
  const invoice = boxes.get(INVOICE)!;
  const threeds = boxes.get(THREEDS)!;
  const slot: Box = { x: g.pad + (g.col - g.card) / 2, y: g.pad + AK_HEAD, w: g.card, h: g.short, col: 0 };
  /* Clear of the cards: in the first column's empty lower half, each name inside the column. */
  const below = (dy: number): Pt => ({ x: slot.x + 10, y: slot.y + slot.h + dy });
  const p: Pt = s.p === "card" ? grip(invoice) : s.p === "rest" ? (compact ? { x: 232, y: 190 } : { x: 64, y: 196 }) : compact ? under(invoice, 0.8) : below(62);
  const side: Pt = s.s === "card" ? grip(threeds) : s.s === "slot" ? { x: slot.x + slot.w * 0.22, y: slot.y + 31 } : s.s === "done" ? below(16) : compact ? { x: 76, y: 236 } : { x: 318, y: 262 };
  return { p, side };
}

/** A cursor on the board: a person's, or an AI's. Its tip is the point. */
function BoardCursor({ name, at, ai, press }: { name: string; at: Pt; ai?: boolean; press?: boolean }) {
  return (
    <span className="mr-cur" data-ai={ai || undefined} data-press={press || undefined} style={{ transform: `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px)` }}>
      {ai ? (
        <svg className="mr-cur__arrow" width="16" height="16" viewBox="0 0 16 16" aria-hidden>
          <defs>
            <linearGradient id="mr-ai-cursor" x1="3.18" y1="15.07" x2="15.5" y2="1.25" gradientUnits="userSpaceOnUse">
              <stop stopColor="#322BFE" />
              <stop offset="0.25" stopColor="#6E3CFE" />
              <stop offset="0.5" stopColor="#A34CFF" />
              <stop offset="0.75" stopColor="#D05DFF" />
              <stop offset="1" stopColor="#F66EFF" />
            </linearGradient>
          </defs>
          <path fillRule="evenodd" clipRule="evenodd" d="M2 2.939 2.939 2 14 6.04v1.396A9 9 0 0 0 7.427 14H5.973L2 2.939Z" fill="url(#mr-ai-cursor)" />
        </svg>
      ) : (
        <svg className="mr-cur__arrow" width="16" height="16" viewBox="-1.5 -1.5 16 16" aria-hidden>
          <path d="M4.315 12.25.289 1.043l.753-.753L12.25 4.383v1.085A9.6 9.6 0 0 0 5.46 12.25H4.315Z" fill="var(--who)" stroke="var(--who-line)" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      )}
      <span className="mr-cur__name">
        {ai ? (
          <span className="mr-cur__sparks">
            <svg width="10" height="10" viewBox="0 0 12 13" aria-hidden>
              <defs>
                <linearGradient id="mr-ai-sparks" x1="1.98" y1="12.39" x2="12.25" y2="0.875" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#322BFE" />
                  <stop offset="0.25" stopColor="#6E3CFE" />
                  <stop offset="0.5" stopColor="#A34CFF" />
                  <stop offset="0.75" stopColor="#D05DFF" />
                  <stop offset="1" stopColor="#F66EFF" />
                </linearGradient>
              </defs>
              <g fill="url(#mr-ai-sparks)">
                <path d="M2.75 8.5c0 .69.56 1.25 1.25 1.25v.5c-.69 0-1.25.56-1.25 1.25h-.5c0-.69-.56-1.25-1.25-1.25v-.5c.69 0 1.25-.56 1.25-1.25h.5Z" />
                <path d="M5.339 3.104c.163-.684 1.16-.686 1.322 0l.013.07.021.128a3.13 3.13 0 0 0 2.63 2.523c.777.112.781 1.237 0 1.35a3.13 3.13 0 0 0-2.65 2.65c-.113.781-1.238.777-1.35 0a3.13 3.13 0 0 0-2.65-2.65c-.78-.113-.778-1.237 0-1.35l.128-.02a3.13 3.13 0 0 0 2.522-2.63l.014-.071Z" />
                <path d="M9.75 1.5c0 .69.56 1.25 1.25 1.25v.5c-.69 0-1.25.56-1.25 1.25h-.5c0-.69-.56-1.25-1.25-1.25v-.5c.69 0 1.25-.56 1.25-1.25h.5Z" />
              </g>
            </svg>
          </span>
        ) : null}
        {name}
      </span>
    </span>
  );
}

/** The plan's Kanban with cards that can change column: every card is placed from the lists. */
function AgentsKanban({ s, size }: { s: AS; size: Size }) {
  const g = size === "wide" ? AK_WIDE : AK_COMPACT;
  const cols = akCols(s, size !== "wide");
  const { boxes, heights } = akLayout(cols, g);
  const home = (id: number) => (id === AK_NEW ? 0 : AK_COLS0.findIndex((ids) => ids.includes(id)));
  return (
    <div className="mr-kanban mr-ak" data-size={size} data-target="ak" data-room={s.room || undefined}>
      {ORDER.map((status, c) => (
        <div key={status} className="mr-kcol mr-ak__col" style={{ height: size === "wide" ? heights[c] : undefined }}>
          <div className="mr-kcol__head">
            <Chip status={status} />
            <span className="mr-kcol__count">
              <Roll align="end">{`${cols[c]!.length}`}</Roll>
            </span>
          </div>
          {/* A card stays its first column's child and is placed on the board from the lists, so
              it is one element all the way to its new column. */}
          {AK_CARDS.map((card, id) => {
            if (home(id) !== c) return null;
            const held = (id === INVOICE && s.heldP) || (id === THREEDS && s.heldS);
            /* The new record has its place before it arrives. */
            const at = boxes.get(id) ?? { x: g.pad + (g.col - g.card) / 2, y: g.pad + AK_HEAD, w: g.card, h: g.short, col: 0 };
            return (
              <div
                key={card.name}
                className="mr-card mr-ak__card"
                data-tone={STATUS[ORDER[at.col]!].tone}
                data-held={held || undefined}
                data-in={id !== AK_NEW || s.added || undefined}
                style={{ width: at.w, height: at.h, transform: `translate(${at.x}px, ${at.y}px) rotate(${held ? 1.5 : 0}deg) scale(${held ? 1.03 : 1})` }}
              >
                <span className="mr-card__title">{card.name}</span>
                <Avatar name={card.owner} size={20} />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/* How long a hand takes between two places, and a card with it (the CSS uses the same). */
const CARRY = 900;

async function agentsScript(a: Act<AS>) {
  const compact = a.layout === "compact";
  await a.wait(900);

  // 1. Priya takes Invoice export and carries it to In progress.
  a.mark("priya");
  a.put({ p: "card" });
  await a.wait(CARRY + 80);
  a.put({ heldP: true });
  await a.wait(260);
  a.put({ movedP: true });
  if (!compact) {
    // The Sidekick is already on its way to 3DS2 migration.
    await a.wait(350);
    a.put({ s: "card" });
    await a.wait(CARRY - 350 + 60);
  } else await a.wait(CARRY + 60);
  a.put({ heldP: false });
  await a.wait(240);
  a.put({ p: "aside" });

  if (!compact) {
    // 2. The Sidekick does the same with 3DS2 migration: out of At risk, into In progress.
    a.mark("sidekick");
    await a.wait(220);
    a.put({ heldS: true });
    await a.wait(260);
    a.put({ movedS: true });
    await a.wait(CARRY + 60);
    a.put({ heldS: false });
    await a.wait(300);
  } else await a.wait(300);

  // 3. Then it adds a record of its own where Priya's card was.
  a.mark("add");
  a.put({ s: "slot" });
  await a.wait(CARRY + 140);
  a.put({ room: true });
  await a.wait(220);
  a.put({ added: true });
  await a.wait(700);
  a.put({ s: "done", p: "look" });
  await a.wait(2600);
}

function AgentsBoard({ poster, still }: { poster?: AS; still?: boolean }) {
  return (
    <Stage<AS>
      width={1120}
      height={640}
      compact={{ below: 640, width: 358, height: 417 }}
      initial={A0}
      poster={poster ?? ADONE}
      accent="#3859FF"
      script={still ? undefined : agentsScript}
      play="once"
      fill
      className="scene mr"
    >
      {(s, rect, layout) => {
        const compact = layout === "compact";
        const origin = rect("ak");
        const { p, side } = akPeers(s, compact ? AK_COMPACT : AK_WIDE, compact);
        const cursors = origin.width ? (
          <>
            <BoardCursor name="Priya" at={{ x: origin.x + p.x, y: origin.y + p.y }} press={s.heldP} />
            <BoardCursor name="Sidekick" ai at={{ x: origin.x + side.x, y: origin.y + side.y }} press={s.heldS} />
          </>
        ) : null;
        const widget = (
          <Widget title="Q3 plan" view={1} size={compact ? "compact" : "wide"}>
            <div className="mr-view" data-on data-crop={compact || undefined}>
              <AgentsKanban s={s} size={compact ? "compact" : "wide"} />
            </div>
          </Widget>
        );
        return compact ? (
          <>
            <div className="mr-ground">{widget}</div>
            {cursors}
          </>
        ) : (
          <>
            <Window url="miro.com/app/board/q3-planning" className="mr-window">
              <Board title="Q3 planning" people={["Priya", "Tom", "Ana"]}>
                <div className="mr-place" style={{ left: 326, top: 96 }}>
                  {widget}
                </div>
                <Stickies s={H0} />
              </Board>
            </Window>
            {cursors}
          </>
        );
      }}
    </Stage>
  );
}

function AgentsScene({ still }: SceneProps) {
  return <AgentsBoard still={still} />;
}

export const miroScenes = {
  "miro-cover": Cover,
  "miro-hero": Hero,
  "miro-roadmap": RoadmapScene,
  "miro-journey": JourneyScene,
  "miro-agents": AgentsScene,
};

/** Other moments of the same scenes, as stills, for checking them at /stage/<name> in development.
    They are not in the scene registry, so no page can ask for them. */
export const miroStills: Record<string, () => ReactNode> = {
  "miro-hero-kanban": () => <HeroBoard poster={{ ...HDONE, view: 1 }} still />,
  "miro-hero-timeline": () => <HeroBoard poster={{ ...HDONE, view: 2 }} still />,
  "miro-hero-menu": () => <HeroBoard poster={{ ...HDONE, view: 2, viewMenu: true, viewHover: 2 }} still />,
  "miro-hero-select": () => <HeroBoard poster={{ ...H0, selected: true, ctx: true, menu: true, hover: 0 }} still />,
  "miro-roadmap-before": () => <RoadmapBoard poster={R0} still />,
  "miro-roadmap-syncing": () => <RoadmapBoard poster={{ jira: true, syncing: true, synced: false }} still />,
  "miro-cover-kanban": () => <CoverCard poster={{ ...HDONE, view: 1 }} still />,
  "miro-cover-timeline": () => <CoverCard poster={{ ...HDONE, view: 2 }} still />,
  "miro-agents-start": () => <AgentsBoard poster={A0} still />,
  "miro-agents-priya": () => <AgentsBoard poster={{ ...A0, movedP: true, heldP: true, p: "card", s: "card" }} still />,
  "miro-agents-sidekick": () => <AgentsBoard poster={{ ...A0, movedP: true, movedS: true, heldS: true, p: "aside", s: "card" }} still />,
  "miro-agents-add": () => <AgentsBoard poster={{ ...A0, movedP: true, movedS: true, p: "aside", s: "slot" }} still />,
};
