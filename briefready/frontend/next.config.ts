import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  transpilePackages: ["three"],
  async redirects() {
    return [
      { source: "/review", destination: "/workspace", permanent: false },
      { source: "/questions", destination: "/workspace?tab=gaps", permanent: false },
      { source: "/diff", destination: "/scope-lock", permanent: false },
    ];
  },
};

export default nextConfig;
