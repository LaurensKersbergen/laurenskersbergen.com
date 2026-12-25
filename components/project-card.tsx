"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { ProjectTags } from "@/components/project-tags";
import { ProjectScene } from "@/components/scenes";
import { useTilt } from "@/components/use-tilt";
import { ground } from "@/lib/ground";
import type { Card } from "@/lib/projects";

/**
 * A project as a card on its vivid ground: the scene hangs from the top-right corner and plays
 * while the pointer is over the card; under it the title, a line and one row of tags, each on a
 * row of its own that every card beside it shares (site.css, Project card), so they line up.
 * It answers a mouse and a press as the homepage's cards do (use-tilt.ts). Its title is an h2, as
 * the cards sit straight under the page's h1.
 */
export function ProjectCard({ project }: { project: Card }) {
  const { card, shadow, onPointerMove, onPointerLeave } = useTilt();

  return (
    <>
      <Link
        ref={card}
        href={`/projects/${project.slug}`}
        className="project-card"
        draggable={false}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        style={{ "--ground": ground(project.color), "--hue-ink": `var(--ui-vivid-${project.color})` } as CSSProperties}
      >
        <div className="project-card__art" aria-hidden="true" data-ss-fill>
          <ProjectScene name={`${project.scene}-cover`} />
        </div>
        <h2 className="project-card__title">{project.title}</h2>
        <p className="project-card__tagline">{project.tagline}</p>
        <ProjectTags tags={project.tags} size="sm" className="project-card__tags" />
      </Link>
      <span ref={shadow} className="project-card__shadow" aria-hidden="true" />
    </>
  );
}
