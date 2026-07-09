import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(process.cwd(), "../.."),
  images: {
    qualities: [75, 95],
  },
  transpilePackages: ["@repo/ui"],
};

export default nextConfig;
