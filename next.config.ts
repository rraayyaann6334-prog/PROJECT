import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/*": ["./prisma/template.db"],
  },
  outputFileTracingExcludes: {
    "/*": ["./data/datasets/**/*", "./data/backups/**/*", "./data/*.db*"],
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
