import type { NextConfig } from "next";

// Browser memanggil /api/* di domain web sendiri; Next.js meneruskannya ke API.
// Dengan begitu cookie sesi dianggap first-party dan tidak diblokir sebagai lintas situs.
const API_PROXY_TARGET = (process.env.API_PROXY_TARGET ?? "http://localhost:4000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_PROXY_TARGET}/api/:path*`,
      },
    ];
  },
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
