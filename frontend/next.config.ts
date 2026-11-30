import type { NextConfig } from "next";

const API_URL = (process.env.API_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  // The browser only talks to Next.js. Anything under /api/* is forwarded to the
  // FastAPI backend (/api/peta/opsi -> {API_URL}/peta/opsi), so no CORS setup is needed.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/:path*` }];
  },
};

export default nextConfig;
