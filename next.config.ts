import type { NextConfig } from "next";
import createMDX from "@next/mdx";
import { dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  outputFileTracingRoot: __dirname,
  /* Addresses the site used to have, sent for good to the nearest page it has now, so a link or a
     search result from before still lands somewhere. The writing pages came down with the 2026
     redesign (remove their two lines when writing comes back); the three projects were removed. */
  async redirects() {
    return [
      { source: "/writing", destination: "/", permanent: true },
      { source: "/writing/:path*", destination: "/", permanent: true },
      ...["meal-planner", "this-site", "example-project"].map((slug) => ({
        source: `/projects/${slug}`,
        destination: "/projects",
        permanent: true,
      })),
      /* What Next.js does by itself until skipTrailingSlashRedirect (below) turns it off: /about/
         goes to /about. Analytics addresses keep their slash. */
      { source: "/:path((?!relay/).+)/", destination: "/:path", permanent: true },
    ];
  },
  /* Analytics goes through the site's own address, so ad blockers don't drop it: /relay is passed
     on to PostHog in the EU (lib/analytics.ts). Its scripts and settings live on a server of their
     own, so those two come first. PostHog's addresses end in a slash, which Next.js would redirect. */
  async rewrites() {
    return [
      ...["static", "array"].map((dir) => ({
        source: `/relay/${dir}/:path*`,
        destination: `https://eu-assets.i.posthog.com/${dir}/:path*`,
      })),
      { source: "/relay/:path*", destination: "https://eu.i.posthog.com/:path*" },
    ];
  },
  skipTrailingSlashRedirect: true,
  async headers() {
    return [
      {
        /* Every response: no guessing a file's type, no framing by other sites, a short referrer
           to other sites, and none of the device features the site never asks for. */
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        /* The pictures in public/ change rarely: a browser keeps one for a day, and for a week
           shows the copy it has while it checks for a newer one. */
        source: "/:dir(images|logos)/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        /* The newsletter's fonts (emails/newsletter.html). A mail app loads them from outside the
           site, which a font only allows with this header. */
        source: "/fonts/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.scdn.co",
        pathname: "/image/**",
      },
    ],
  },
};

const withMDX = createMDX({});

export default withMDX(nextConfig);
