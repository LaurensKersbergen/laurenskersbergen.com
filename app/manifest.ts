import type { MetadataRoute } from "next";
import { siteDescription, siteName } from "@/lib/site";

/**
 * What a browser or a phone's home screen calls the site, and the icon it shows for it. A website,
 * not an app: it opens in the browser. The icon is the engraved portrait, which has no vector
 * original, so there is no icon.svg; the 512 is enlarged from the 192 (app/icon.png) until a
 * larger original replaces it.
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
