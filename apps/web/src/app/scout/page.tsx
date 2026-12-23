import type { Metadata } from "next";
import type { ComponentProps } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import B2bRadarPage, { dynamic } from "../b2b/radar/page";

export { dynamic };

const SCOUT_TITLE = "SkillDuel Scout | Verified Engineering Talent Directory";
const SCOUT_DESCRIPTION =
  "Browse pseudonymized engineers ranked by replay-verified OpenSkill Elo, Ed25519 Match Proof Receipts, and 30-second Skill Reels. Double-opt-in intros only.";

export const metadata: Metadata = {
  title: SCOUT_TITLE,
  description: SCOUT_DESCRIPTION,
  alternates: {
    canonical: "/scout",
  },
  openGraph: {
    title: `${SCOUT_TITLE} | SkillDuel`,
    description: SCOUT_DESCRIPTION,
    url: "https://skillduel.xyz/scout",
    type: "website",
    images: [
      {
        url: "/api/og/rank-card?demo=1",
        width: 1200,
        height: 630,
        alt: "SkillDuel Scout Verified Engineering Talent Directory",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SCOUT_TITLE} | SkillDuel`,
    description: SCOUT_DESCRIPTION,
    images: ["/api/og/rank-card?demo=1"],
  },
};

const SCOUT_BREADCRUMB_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: "https://skillduel.xyz",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "SkillDuel Scout",
      item: "https://skillduel.xyz/scout",
    },
  ],
};

export default async function ScoutPage(
  props: ComponentProps<typeof B2bRadarPage>
) {
  return (
    <>
      <JsonLd data={SCOUT_BREADCRUMB_JSON_LD} />
      <B2bRadarPage {...props} />
    </>
  );
}
