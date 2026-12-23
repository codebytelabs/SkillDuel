import type { NextConfig } from "next";

const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "X-DNS-Prefetch-Control",
    value: "on",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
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
    "/api/sandbox/sql": ["./src/app/api/sandbox/sql/pglite/**/*"],
    "/api/matches/settle": ["./src/app/api/sandbox/sql/pglite/**/*"],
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
