import type { MetadataRoute } from "next";

const DISALLOWED_PATHS = ["/api/", "/auth/", "/sign-in", "/settings", "/b2b/"];

const ALLOWED_AGENTS = [
  "Googlebot",
  "Bingbot",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-Web",
  "PerplexityBot",
  "Google-Extended",
  "Applebot-Extended",
  "Amazonbot",
  "CCBot",
  "Bytespider",
  "*",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: ALLOWED_AGENTS.map((userAgent) => ({
      userAgent,
      allow: "/",
      disallow: DISALLOWED_PATHS,
    })),
    sitemap: "https://skillduel.xyz/sitemap.xml",
    host: "https://skillduel.xyz",
  };
}
