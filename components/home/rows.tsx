import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { projectIcons } from "./project-icons";

const logos: Record<string, string> = { Miro: "/logos/miro.png", KPN: "/logos/kpn.png", Hori: "/logos/hori.svg", Olna: "/logos/olna.svg" };

export type Row = { name: string; line: string; when?: string; href?: string; color: string };

/**
 * A plain list of things by name: a mark (the company's logo, a project's icon, or else its first letter on its colour),
 * the name, a line about it, and when, if there is a when. A row with somewhere to go is a link.
 */
export function Rows({ rows }: { rows: Row[] }) {
  return (
    <ul className="home__rows" data-reveal>
      {rows.map((row) => {
        const inner = (
          <>
            {logos[row.name] ? (
              <Image src={logos[row.name]} alt="" width={48} height={48} className="home__mark" />
            ) : projectIcons[row.name] ? (
              projectIcons[row.name]
            ) : (
              <span className="home__mark home__mark--letter" style={{ "--hue": `var(--ui-vivid-${row.color})` } as CSSProperties} aria-hidden="true">
                {/* The first letter as a reader sees it: an emoji or an accented letter is one, not half of one. */}
                {[...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(row.name.trim())][0]?.segment.toUpperCase() ?? "?"}
              </span>
            )}
            <span className="home__row-name">{row.name}</span>
            {/* One line, cut with an ellipsis when it is long: the whole of it on hover. */}
            <span className="home__row-line" title={row.line}>
              {row.line}
            </span>
            {row.when ? <span className="home__row-when">{row.when}</span> : null}
          </>
        );
        return (
          <li key={row.name}>
            {row.href ? (
              <Link href={row.href} className="home__row">
                {inner}
              </Link>
            ) : (
              <span className="home__row">{inner}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
