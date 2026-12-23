import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const outfit = localFont({
  src: [
    { path: "./fonts/Outfit-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/Outfit-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/Outfit-800.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-display",
  display: "swap",
});

const plusJakartaSans = localFont({
  src: [
    { path: "./fonts/PlusJakartaSans-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/PlusJakartaSans-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/PlusJakartaSans-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/PlusJakartaSans-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-body",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: [
    { path: "./fonts/JetBrainsMono-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/JetBrainsMono-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/JetBrainsMono-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SkillDuel | 3-Minute Skill Duels. Verified Elo.",
  description:
    "Live 3-minute 1v1 competitive skill arenas in Bug Hunt, SQL Speedrun, and AI vs Real Forensics with replay-verified OpenSkill Elo and Ed25519 Match Proof Receipts.",
  metadataBase: new URL("https://skillduel.xyz"),
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "32x32" },
    ],
    apple: "/apple-icon.png",
  },
  openGraph: {
    title: "SkillDuel | 3-Minute Skill Duels. Verified Elo.",
    description:
      "Live 3-minute 1v1 competitive skill arenas in Bug Hunt, SQL Speedrun, and AI vs Real Forensics with replay-verified OpenSkill Elo and Ed25519 Match Proof Receipts.",
    url: "https://skillduel.xyz",
    siteName: "SkillDuel",
    images: [
      {
        url: "/api/og/rank-card?demo=1",
        width: 1200,
        height: 630,
        alt: "SkillDuel Verified Elo Calibration Slip",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SkillDuel | 3-Minute Skill Duels. Verified Elo.",
    description:
      "Live 3-minute 1v1 competitive skill arenas in Bug Hunt, SQL Speedrun, and AI vs Real Forensics with replay-verified OpenSkill Elo and Ed25519 Match Proof Receipts.",
    images: ["/api/og/rank-card?demo=1"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-surface="concrete"
      className={`${outfit.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-dvh bg-[var(--sd-bg)] text-[var(--sd-ink)] font-[family-name:var(--sd-font-body)] antialiased">
        {children}
      </body>
    </html>
  );
}
