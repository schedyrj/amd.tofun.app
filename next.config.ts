import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // A self-contained server in .next/standalone — what the Docker image runs.
  output: "standalone",
  poweredByHeader: false,
  images: { unoptimized: true },
  // Keep `next dev` from writing editor rule files into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
