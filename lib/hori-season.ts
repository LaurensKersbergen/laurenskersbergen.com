/*
 * The garden pictures on Hori's card (components/scenes/hori.tsx), one per week of the season. Kept
 * out of the scene, which only runs in the browser, so the homepage can fetch the resting one early.
 */

/** The week the card rests on: the first of August. */
export const HORI_REST_WEEK = 28;

export const horiSeasonPicture = (week: number) => `/images/hori/season-${String(week).padStart(2, "0")}.webp`;

/** What the card shows until it plays. */
export const HORI_REST_PICTURE = horiSeasonPicture(HORI_REST_WEEK);
