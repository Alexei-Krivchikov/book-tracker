import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Otherwise `next dev` keeps appending its own sections to the tracked AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "books.google.com",
      },
      {
        protocol: "https",
        hostname: "books.google.com",
      },
      {
        protocol: "https",
        hostname: "covers.openlibrary.org",
      },
    ],
  },
};

export default nextConfig;
