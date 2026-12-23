import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@skillduel/shared",
    "@skillduel/db",
    "@skillduel/sandbox-wasm",
    "@skillduel/verifier",
    "@skillduel/anticheat",
    "@skillduel/rating",
    "@skillduel/receipts",
    "@skillduel/auth",
  ],
  serverExternalPackages: ["@resvg/resvg-js", "postgres", "@electric-sql/pglite", "satori"],
  outputFileTracingIncludes: {
    "/api/og/rank-card": ["./src/app/api/og/rank-card/fonts/**/*"],
    "/api/sandbox/sql": [
      "./node_modules/@electric-sql/pglite/dist/**/*",
      "../../node_modules/@electric-sql/pglite/dist/**/*",
      "../../packages/sandbox-wasm/node_modules/@electric-sql/pglite/dist/**/*",
    ],
    "/api/matches/settle": [
      "./node_modules/@electric-sql/pglite/dist/**/*",
      "../../node_modules/@electric-sql/pglite/dist/**/*",
      "../../packages/sandbox-wasm/node_modules/@electric-sql/pglite/dist/**/*",
    ],
  },
  webpack: (config, { isServer }) => {
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js", ".jsx"],
      ".mjs": [".mts", ".mjs"],
      ".cjs": [".cts", ".cjs"],
    };
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push("@electric-sql/pglite");
    }
    return config;
  },
};

export default nextConfig;
