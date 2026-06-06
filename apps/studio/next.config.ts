import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@summon/contracts", "@limrun/ui"],
  experimental: {
    serverActions: {
      bodySizeLimit: "1mb"
    }
  }
};

export default nextConfig;
