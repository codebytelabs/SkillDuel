import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SkillDuel | 3-Minute Skill Duels. Verified Elo.",
    short_name: "SkillDuel",
    description:
      "Live 3-minute 1v1 competitive skill arenas in Bug Hunt, SQL Speedrun, and AI vs Real Forensics with replay-verified OpenSkill Elo and Ed25519 Match Proof Receipts.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF8F5",
    theme_color: "#FAF8F5",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
      {
        src: "/favicon.ico",
        sizes: "32x32",
        type: "image/x-icon",
      },
    ],
  };
}
