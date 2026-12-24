"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { ProjectScene } from "@/components/scenes";
import { useTilt } from "@/components/use-tilt";
import type { Card } from "@/lib/projects";
import "./showcase-card.css";
import { swatchStyle, type Swatch } from "@/lib/palette";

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

/**
 * A project as a card you can feel: the vivid ground, its years small over the title, the
 * title large, a line, and the scene in an inset panel whose corners run parallel to the card's.
 *
 * Under a mouse it lifts and leans toward the pointer (use-tilt.ts). A press answers on
 * pointer-down. Touch screens and reduced motion get the press and nothing else.
 *
 * Its four parts are four rows. In a grid that hands its rows down (.home__cards), the cards in a
 * row share them, so a line that wraps in one makes room in all, every panel starts at the same
 * height and every card ends at the same place.
 */
export function ShowcaseCard({ project, heading: Heading = "h3" }: { project: Card; heading?: "h2" | "h3" }) {
  const { card, shadow, onPointerMove, onPointerLeave } = useTilt();

  return (
    <Link
      ref={card}
      href={`/projects/${project.slug}`}
      className="showcase-card"
      /* The glass edge, as one switch: drop this attribute for the plain block. */
      data-glass=""
      draggable={false}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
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
