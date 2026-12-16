import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server in .next/standalone for a minimal container image.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  // Hide the floating Next.js indicator; build and runtime errors still appear.
  devIndicators: false,
};

export default nextConfig;
