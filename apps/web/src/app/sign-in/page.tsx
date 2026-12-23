import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInClient } from "./SignInClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In | SkillDuel",
  description:
    "Sign in or create your SkillDuel account to keep verified Elo ratings, signed match receipts, and opt-in Skill Reels.",
};

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <SignInClient />
    </Suspense>
  );
}
