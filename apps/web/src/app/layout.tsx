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

const SITE_TITLE = "SkillDuel | 3-Minute Skill Duels. Verified Elo.";
const SITE_DESCRIPTION =
  "Play 3-minute competitive skill duels in Bug Hunt, SQL Speedrun (PGlite WASM), and AI vs Real Forensics. Earn server-verified OpenSkill Elo and Ed25519 receipts.";

export const metadata: Metadata = {
  metadataBase: new URL("https://skillduel.xyz"),
  applicationName: "SkillDuel",
  title: {
    default: SITE_TITLE,
    template: "%s | SkillDuel",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "SkillDuel",
    "SQL speedrun",
    "JavaScript bug hunt",
    "AI vs real forensics",
    "verified coding Elo",
    "Ed25519 skill receipt",
    "PGlite WASM SQL practice",
    "LeetCode alternative",
    "HackerRank alternative",
    "developer skill verification",
  ],
  authors: [{ name: "Vishnu M", url: "https://codebytelabs.com" }],
  creator: "Codebyte Labs",
  publisher: "Codebyte Labs",
  alternates: {
    canonical: "/",
    languages: {
      en: "https://skillduel.xyz",
      "x-default": "https://skillduel.xyz",
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "32x32" },
    ],
    apple: "/apple-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://skillduel.xyz",
    siteName: "SkillDuel",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/api/og/rank-card?demo=1",
        width: 1200,
        height: 630,
        alt: "SkillDuel Verified Elo Calibration Slip",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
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
