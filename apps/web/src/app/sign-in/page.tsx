import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInClient } from "./SignInClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in or create your SkillDuel account to keep verified Elo ratings, signed match receipts, and opt-in Skill Reels.",
  alternates: {
    canonical: "/sign-in",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <SignInClient />
    </Suspense>
  );
}
