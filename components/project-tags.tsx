import type { CSSProperties } from "react";
import { cn, Tag } from "@kit/ui";
import { palette, swatchStyle, type Swatch } from "@/lib/palette";

const sizes = {
  /* The project page's meta row: 36px chips (32px on phones) in the kit's tag shape. */
  lg: "h-9 rounded-[0.625rem] px-3 text-[1.0625rem] font-medium max-md:h-8 max-md:px-2.5 max-md:text-[0.9375rem]",
  /* A card's row: 26px chips in the card's own hue (its --hue-ink) rather than each tag's, so the
     tags read as part of the card (.project-tag--card in components/tiles.css). */
  sm: "h-6.5 rounded-[0.4375rem] px-2 text-[0.8125rem] font-medium",
} as const;

/*
 * Each tag's swatch from the site's palette (lib/palette.ts), chosen so no project shows the same
 * colour twice: Miro is sky, lavender and lime; KPN sky, lime and pink; Growth Tribe sky, coral
 * and mint; Hori peach, mint and yellow. A tag not named here takes a swatch from its name, the
 * same one every time.
 */
const TAG_SWATCH: Record<string, Swatch> = {
  "Product management": "sky",
  AI: "lavender",
  Growth: "lime",
  Marketing: "pink",
  Learning: "coral",
  "Zero to one": "mint",
  "Side project": "peach",
  "Design and build": "mint",
  "3D": "yellow",
};

const swatches = Object.keys(palette) as Swatch[];

function swatchOf(tag: string): Swatch {
  if (TAG_SWATCH[tag]) return TAG_SWATCH[tag];
  let hash = 0;
  for (const char of tag.trim().toLowerCase()) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return swatches[hash % swatches.length];
}

/**
 * A project's tags in the kit's Tag. On the project page each is a small block of its own colour
 * with the site's glass edge, like the cards; on a card they all take the card's hue instead.
 * Tags name categories, never years.
 */
export function ProjectTags({ tags, size, className }: { tags: string[]; size: keyof typeof sizes; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-1.5", size === "lg" && "gap-2", className)} aria-label="Tags">
      {/* A tag named twice in a project's frontmatter shows once (and the keys stay unique). */}
      {[...new Set(tags)].map((tag) => (
        <li key={tag} className="flex" style={size === "lg" ? (swatchStyle(swatchOf(tag)) as CSSProperties) : undefined}>
          <Tag className={cn(sizes[size], "project-tag", size === "sm" && "project-tag--card")}>{tag}</Tag>
        </li>
      ))}
    </ul>
  );
}
