import { fileURLToPath } from "node:url";
import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";

const root = fileURLToPath(new URL("../..", import.meta.url));

const config: NextConfig = {
  reactStrictMode: true,
  turbopack: { root },
  outputFileTracingRoot: root,
  // Two root layouts ((docs) and (preview)) need app/global-not-found.tsx for unmatched URLs.
  experimental: { globalNotFound: true },
  // The changelog moved into the docs.
  async redirects() {
    return [{ source: "/changelog", destination: "/docs/changelog", permanent: true }];
  },
};

export default createMDX()(config);
