import type { MetadataRoute } from "next";
import { siteDescription, siteName } from "@/lib/site";

/**
 * What a browser or a phone's home screen calls the site, and the icon it shows for it. A website,
 * not an app: it opens in the browser. The icon is the grey engraved portrait the pages use
 * (public/images/laurens-portrait.webp), cropped to the face in a circle; it has no vector
 * original, so there is no icon.svg. Every size, the 512 included, is cut from that 1254px original.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteName,
    short_name: "Laurens",
    description: siteDescription,
    start_url: "/",
    display: "browser",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
