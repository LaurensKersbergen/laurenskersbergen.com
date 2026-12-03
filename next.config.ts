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
