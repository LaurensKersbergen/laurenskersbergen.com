"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { ProjectScene } from "@/components/scenes";
import type { Card } from "@/lib/projects";
import "./showcase-card.css";
import { swatchStyle, type Swatch } from "@/lib/palette";

/* A critically damped spring (no overshoot), about 0.4s to settle: Apple's default for a move. */
const STIFFNESS = 247;
const DAMPING = 31.4;
/* How far the card leans toward the pointer, in degrees, and how much it lifts. */
const TILT = 3.5;

/*
 * How much of each cover scene's 440px stage holds the scene, counted from the right edge. The
 * covers were drawn for the old card, hung from its top-right corner with the card's ground
 * showing to their left; in this card's panel that would be an empty strip. So the stage is drawn
 * wider than the panel and pinned to its right, until exactly this much of it shows: the scene
 * then fills the panel from edge to edge. A few pixels under each scene's own width (328, 340,
 * 360), so its rounded left edge is cut off too. KPN's is a column with ground on both sides:
 * 364 leaves it the same margin left and right.
 */
/* Each project's block of colour, from the site's palette (lib/palette.ts). */
const BLOCK: Record<string, Swatch> = {
  miro: "yellow",
  hori: "peach",
  "growth-tribe": "lavender",
  kpn: "lime",
};

const SEEN: Record<string, number> = { miro: 324, "growth-tribe": 336, hori: 356, kpn: 364 };

type Springs = { x: number; y: number; lift: number; vx: number; vy: number; vl: number; tx: number; ty: number; tl: number };

/**
 * A project as a card you can feel: the vivid ground, its years small over the title, the
 * title large, a line, and the scene in an inset panel whose corners run parallel to the card's.
 *
 * Under a mouse it lifts and leans toward the pointer. Three springs drive that (lean across, lean down, lift), each starting from where it
 * is now, so leaving and re-entering mid-motion never jumps. A press answers on pointer-down.
 * Touch screens and reduced motion get the press and nothing else.
 *
 * Its four parts are four rows. In a grid that hands its rows down (.lab__cards), the cards in a
 * row share them, so a line that wraps in one makes room in all, every panel starts at the same
 * height and every card ends at the same place.
 */
export function ShowcaseCard({ project, heading: Heading = "h3" }: { project: Card; heading?: "h2" | "h3" }) {
  const card = useRef<HTMLAnchorElement>(null);
  const state = useRef<Springs>({ x: 0, y: 0, lift: 0, vx: 0, vy: 0, vl: 0, tx: 0, ty: 0, tl: 0 });
  const shadow = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const last = useRef(0);

  const run = () => {
    if (frame.current) return;
    last.current = performance.now();
    const tick = (now: number) => {
      const el = card.current;
      if (!el) return;
      const s = state.current;
      const dt = Math.min(0.032, (now - last.current) / 1000);
      last.current = now;
      /* Each spring on its own: across, down and lift never wait for one another. */
      s.vx += (STIFFNESS * (s.tx - s.x) - DAMPING * s.vx) * dt;
      s.vy += (STIFFNESS * (s.ty - s.y) - DAMPING * s.vy) * dt;
      s.vl += (STIFFNESS * (s.tl - s.lift) - DAMPING * s.vl) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.lift += s.vl * dt;
      /* Written straight onto the three things that change, never as a variable on the card: a
         variable there would have the browser restyle the whole scene inside it every frame. */
      const lift = Math.max(0, Math.min(1, s.lift));
      el.style.transform = `perspective(64rem) rotateX(${(-s.y * TILT).toFixed(3)}deg) rotateY(${(s.x * TILT).toFixed(3)}deg) scale(${(1 + s.lift * 0.012).toFixed(4)})`;
      if (shadow.current) shadow.current.style.opacity = lift.toFixed(3);
      const still = Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) + Math.abs(s.tl - s.lift) < 0.001 && Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.vl) < 0.001;
      if (still && s.tl === 0) el.style.transform = "";
      frame.current = still ? 0 : requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const follows = (event: PointerEvent) => event.pointerType === "mouse" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function move(event: PointerEvent<HTMLAnchorElement>) {
    if (!follows(event)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - box.left) / box.width;
    const py = (event.clientY - box.top) / box.height;
    /* -1 to 1 from the card's middle. */
    Object.assign(state.current, { tx: px * 2 - 1, ty: py * 2 - 1, tl: 1 });
    run();
  }

  function leave() {
    Object.assign(state.current, { tx: 0, ty: 0, tl: 0 });
    run();
  }

  return (
    <Link
      ref={card}
      href={`/projects/${project.slug}`}
      className="showcase-card"
      /* The glass edge, as one switch: drop this attribute for the plain block. */
      data-glass=""
      draggable={false}
      onPointerMove={move}
      onPointerLeave={leave}
      style={swatchStyle(BLOCK[project.scene] ?? "yellow") as CSSProperties}
    >
      {/* On the card a range of years takes a dash ("2021 – 2022"); elsewhere the site writes "to". */}
      <span className="showcase-card__top">{project.period.replace(/ to /i, " – ")}</span>
      <Heading className="showcase-card__title">{project.title}</Heading>
      <p className="showcase-card__line">{project.tagline}</p>
      <span className="showcase-card__media" aria-hidden="true">
        <span className="showcase-card__stage project-card__art" style={{ "--seen": SEEN[project.scene] ?? 440 } as CSSProperties} data-ss-fill>
          <ProjectScene name={`${project.scene}-cover`} />
        </span>
      </span>
      <span ref={shadow} className="showcase-card__shadow" aria-hidden="true" />
    </Link>
  );
}
