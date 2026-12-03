"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { ProjectTags } from "@/components/project-tags";
import { ProjectScene } from "@/components/scenes";
import { ground } from "@/lib/ground";
import type { Card } from "@/lib/projects";

export type { Card };


/**
 * A project as a card on its vivid ground: the scene hangs from the top-right corner and plays
 * while the pointer is over the card; under it the title, a line and one row of tags, each on a
 * row of its own that every card beside it shares (site.css, Project card), so they line up.
 * `heading` is the title's level: h3 under the homepage's "Selected work", h2 where the cards sit
 * straight under the page's h1 (Projects), so no level is skipped.
 */
export function ProjectCard({ project, heading: Heading = "h3" }: { project: Card; heading?: "h2" | "h3" }) {
  return (
    <Link
      href={`/projects/${project.slug}`}
      className="project-card"
      draggable={false}
      style={{ "--ground": ground(project.color), "--hue-ink": `var(--ui-vivid-${project.color})` } as CSSProperties}
    >
      <div className="project-card__art" aria-hidden="true" data-ss-fill>
        <ProjectScene name={`${project.scene}-cover`} />
      </div>
      <Heading className="project-card__title">{project.title}</Heading>
      <p className="project-card__tagline">{project.tagline}</p>
      <ProjectTags tags={project.tags} size="sm" className="project-card__tags" />
    </Link>
  );
}
