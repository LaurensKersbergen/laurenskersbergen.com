import type { NextConfig } from "next";
import createMDX from "@next/mdx";
import { createRequire } from "module";
import { dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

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
    ];
  },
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
    ];
  },
  /* Next adds a file of stand-ins for features old browsers lack (Array.at, Object.hasOwn, flat,
     trimStart and others) to every page, whatever browsers the site is built for. Each stand-in
     checks first and does nothing where the feature exists, and it exists in every browser
     package.json's browserslist names: the ones that can draw the site's CSS at all (light-dark(),
     round(), subgrid, container queries). So the file is left out of the build. */
  webpack(config, { isServer }) {
    if (!isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
        [require.resolve("next/dist/build/polyfills/polyfill-module")]: false,
      };
    }
    return config;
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
