import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { RevealObserver } from "@/components/reveal-observer";
import { RevealOnLoad } from "@/components/reveal-on-load";
import { SiteFooter } from "@/components/site-footer";
import { SiteIsland } from "@/components/site-island";
import { KeyboardShortcuts } from "@/components/keyboard-shortcuts";
import { LiquidGlass } from "@/components/liquid-glass";
import { HeaderBookCall, SiteName } from "@/components/site-name";
import { UISounds } from "@/components/ui-sounds";
import { siteDescription, siteName, siteTitle, siteUrl } from "@/lib/site";
import "./globals.css";

/* The site-wide defaults; each page adds its own title, description and canonical URL through
   pageMetadata (lib/seo.ts). Relative URLs in any page's metadata resolve against siteUrl. */
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: `%s | ${siteName}`,
  },
  description: siteDescription,
  applicationName: siteName,
  authors: [{ name: siteName, url: siteUrl }],
  creator: siteName,
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
};

// Lets the floating menu sit above the iPhone home indicator with env(safe-area-inset-bottom).
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

/* Geist Sans, as geist/font/sans declares it, in two files. Every page opens with the first: the
   Latin letters with their accents, punctuation and arrows (app/fonts/Geist-Latin.woff2, made from
   the full font with pyftsubset, keeping the weight axis and every OpenType feature; 38 kB where
   the full font is 58 kB). The second is the full font, for the characters the first leaves out
   (Cyrillic, some symbols), and a browser only fetches it when a page shows one of them, which
   only /listening can. Together they cover exactly what the full font covers, so no character
   changes font. Both ranges are the font's own: change one and the other must change with it.
   The fallback (Arial, sized to Geist) is worked out from the full font, as before.
   brand.css joins the two as --font-geist-sans. */
const GeistLatin = localFont({
  src: "./fonts/Geist-Latin.woff2",
  variable: "--font-geist-latin",
  weight: "100 900",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+20-7E, U+A0-AC, U+AE-113, U+116-12B, U+12E-137, U+139-13E, U+141-148, U+14A-14D, U+150-17E, U+1CD-1CE, U+1E6-1E9, U+218-21B, U+2B9, U+2BC, U+2C6-2C8, U+2D8-2DD, U+300-304, U+306-308, U+30A-30C, U+312, U+326-328, U+335-338, U+1E20-1E21, U+1E80-1E85, U+1EBC-1EBD, U+1EF2-1EF3, U+1EF8-1EF9, U+2013-2014, U+2018-201A, U+201C-201E, U+2020-2022, U+2026, U+2030, U+2032-2033, U+2039-203A, U+2044, U+20AC, U+2122, U+2190-2199, U+219D, U+21A9-21AA, U+21B0-21B1, U+21B3-21B5, U+21E4-21E5, U+21E7, U+2212, U+2248, U+2260, U+2264-2265, U+23CE",
    },
  ],
});
const GeistRest = localFont({
  src: "../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2",
  variable: "--font-geist-rest",
  weight: "100 900",
  preload: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+18F, U+192, U+1E4-1E5, U+237, U+259, U+39B, U+3A9, U+3BB, U+3C0, U+400-45F, U+462-463, U+46A-46B, U+472-475, U+490-493, U+496-497, U+49A-49B, U+4A2-4A3, U+4AE-4B3, U+4B6-4B7, U+4BA-4BB, U+4C0, U+4CF, U+4D8-4D9, U+4E2-4E3, U+4E8-4E9, U+4EE-4EF, U+E3F, U+1E9E, U+2070, U+2074-2079, U+2080-2089, U+20AA, U+20B4, U+20B9, U+20BD, U+2107, U+2116-2117, U+2153-2155, U+215B-215E, U+2202, U+2206, U+220F, U+2211, U+221A, U+221E, U+222B, U+240B-240C, U+2460-2468, U+24EA, U+24FF, U+25B2-25B3, U+25B6-25B7, U+25BC-25BD, U+25C0-25C1, U+25CA-25CC, U+25CF, U+2639-263A, U+2776-277E, U+3003, U+3008-3011, U+3014-3017, U+301C, U+A78B-A78C, U+F8FF, U+FB01-FB02",
    },
  ],
});

/* Geist Mono, as geist/font/mono declares it, but not preloaded: no page shows monospace text
   when it opens (a scene may, further into its loop), so its 57 kB no longer downloads ahead of
   the styles and the text font on every visit. It loads the moment something uses it. */
const GeistMono = localFont({
  src: "../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  adjustFontFallback: false,
  fallback: ["ui-monospace", "SFMono-Regular", "Roboto Mono", "Menlo", "Monaco", "Liberation Mono", "DejaVu Sans Mono", "Courier New", "monospace"],
  weight: "100 900",
  preload: false,
});

/* Set before the first paint: scripts run, so blocks may wait to reveal themselves (site.css). */
const motionFlag = `document.documentElement.setAttribute('data-motion','');`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${GeistLatin.variable} ${GeistRest.variable} ${GeistMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionFlag }} />
      </head>
      <body className="min-h-screen">
        {/* The first stop for a keyboard: straight past the header to the page's own content. */}
        <a href="#main" className="skip-link">
          skip to content
        </a>
        <header>
          <SiteName />
          <HeaderBookCall />
          <SiteIsland />
          <LiquidGlass />
        </header>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
        <RevealOnLoad />
        <RevealObserver />
        <KeyboardShortcuts />
        <UISounds />
      </body>
    </html>
  );
}
