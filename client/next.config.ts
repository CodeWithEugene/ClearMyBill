import type { NextConfig } from "next";

// The API is its own Vercel project (server/api). Proxying /api keeps one origin: no CORS.
const API_ORIGIN = process.env.API_ORIGIN ?? "https://clearmybill-api.vercel.app";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_ORIGIN}/api/:path*` }];
  },
};

export default nextConfig;
