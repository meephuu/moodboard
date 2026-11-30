import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Let devices on the local network (e.g. an iPad) use the dev server.
  allowedDevOrigins: ["192.168.1.*"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
