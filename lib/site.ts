/** The handles the footer links to. Each one is checked against a profile Laurens owns. */
export const socials = [
  { label: "@lvkersbergen", href: "https://x.com/lvkersbergen" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/lvkersbergen/" },
  { label: "GitHub", href: "https://github.com/LaurensKersbergen" },
  { label: "Email", href: "mailto:hey@laurenskersbergen.com" },
] as const;

export const email = "hey@laurenskersbergen.com";

/** The Cirrux booking page the "work with me" button opens: a 30-minute call on Laurens's calendar. */
export const bookingUrl = "https://book.cirrux.co/s/laurenskersbergen";

/**
 * Where the site lives: www, since the bare domain redirects there. Canonical URLs, the sitemap,
 * robots.txt, social previews and structured data all use it, so nothing points at a redirect.
 */
export const siteUrl = "https://www.laurenskersbergen.com";

export const siteName = "Laurens Kersbergen";

/** The homepage's title, and the default for anything without one of its own. */
export const siteTitle = "Laurens Kersbergen, AI product manager in Amsterdam";

/**
 * Under 160 characters, so search results and link previews show all of it (lib/seo.ts, clip). Both
 * of the ways he wants to be found: the AI product manager, at Miro, and the entrepreneur who
 * builds his own products (lib/profile.ts).
 */
export const siteDescription =
  "Laurens Kersbergen, AI product manager in Amsterdam: core product and AI at Miro. And an internet entrepreneur who builds his own products, prototyping with AI.";

export const xHandle = "@lvkersbergen";
