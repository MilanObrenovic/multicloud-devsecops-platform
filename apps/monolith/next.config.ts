import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Hide the floating Next.js indicator; build and runtime errors still appear.
  devIndicators: false,
};

export default nextConfig;
