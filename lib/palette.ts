/**
 * The site's blocks of colour, in the spirit of alma.food: each a full-strength ground and, for
 * text on it, a near-black of the same hue. The same in light and dark mode: a block is a printed
 * swatch, not a tint of the page. The Selected work cards, the Approach card backs and the project
 * tags all draw from this one set, so every colour on a page is one family.
 */
export const palette = {
  yellow: ["#ffc83d", "#3a2600"],
  peach: ["#fdb98c", "#40190a"],
  lavender: ["#b9b4ff", "#1c1657"],
  lime: ["#aee35a", "#12331a"],
  sky: ["#8fd0ff", "#062f4d"],
  pink: ["#ffaed3", "#4d0a2c"],
  mint: ["#7fe5c6", "#053b2d"],
  coral: ["#ff917c", "#4a1006"],
} as const satisfies Record<string, readonly [ground: string, deep: string]>;

export type Swatch = keyof typeof palette;

/** A swatch as the two custom properties a block reads: --ground for the fill, --deep for its text. */
export const swatchStyle = (swatch: Swatch) => ({ "--ground": palette[swatch][0], "--deep": palette[swatch][1] });
