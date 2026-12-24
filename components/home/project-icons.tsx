import type { ReactNode } from "react";

/*
 * Placeholder app icons for the projects without a logo yet, in the manner of marc.io's list: a
 * small rounded square of one solid colour with a single bold mark in white. Drawn on a 24 grid,
 * so they stay crisp at the row's 24px. Swap each for the real icon once there is one.
 */
function Tile({ ground, children }: { ground: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="home__mark home__mark--icon" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill={ground} />
      <g fill="none" stroke="#fff" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  );
}

export const projectIcons: Record<string, ReactNode> = {
  /* A seedling: two leaves on a stem. */
  Hori: (
    <Tile ground="#2f9e44">
      <path d="M12 18.5v-6.5" />
      <path d="M12 12c0-3 2-4.5 5-4.5 0 3-2 4.5-5 4.5Z" fill="#fff" />
      <path d="M12 13.5c0-2.4-1.6-3.5-4-3.5 0 2.4 1.6 3.5 4 3.5Z" fill="#fff" />
    </Tile>
  ),
  /* A ring, as the health rings close. */
  Olna: (
    <Tile ground="#5e5ce6">
      <circle cx="12" cy="12" r="5.25" strokeWidth="2.75" />
    </Tile>
  ),
  /* A sound wave. */
  Soundbite: (
    <Tile ground="#ff7a00">
      <path d="M7 10.5v3M10 8v8M13 6.5v11M16 9v6" />
    </Tile>
  ),
  /* Two people side by side. */
  Workmates: (
    <Tile ground="#0a84ff">
      <circle cx="9" cy="9.25" r="2.25" fill="#fff" stroke="none" />
      <circle cx="15" cy="9.25" r="2.25" fill="#fff" stroke="none" />
      <path d="M5.5 17.5c.4-2.2 1.8-3.5 3.5-3.5s3.1 1.3 3.5 3.5M11.5 17.5c.4-2.2 1.8-3.5 3.5-3.5s3.1 1.3 3.5 3.5" />
    </Tile>
  ),
  /* An apple. */
  Fitical: (
    <Tile ground="#ff2d55">
      <path d="M12 9c-1.2-1-4.5-1-5 2 -.4 2.6 1.2 6 3 6.5 .8.2 1.2-.2 2-.2s1.2.4 2 .2c1.8-.5 3.4-3.9 3-6.5-.5-3-3.8-3-5-2Z" fill="#fff" stroke="none" />
      <path d="M12 9c0-1.5.6-2.6 1.8-3.2" strokeWidth="1.75" />
    </Tile>
  ),
};
