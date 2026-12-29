import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Images uploaded from /placeholders are larger than the 1 MB default.
  experimental: { serverActions: { bodySizeLimit: "20mb" } },
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
