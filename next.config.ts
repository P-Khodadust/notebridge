import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The consent screen must never be framed: a hidden "Allow" button could be clicked by mistake.
  headers: async () => [
    {
      source: "/:path*",
      headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" }],
    },
  ],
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
