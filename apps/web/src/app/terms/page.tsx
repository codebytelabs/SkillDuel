import type { Metadata } from "next";
import Link from "next/link";
import {
  FileText,
  Scale,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { JsonLd } from "@/components/seo/JsonLd";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms governing SkillDuel Live Preview, zero gambling subscription competition, fair play verification, and intellectual property.",
  alternates: {
    canonical: "/terms",
  },
};

const TERMS_BREADCRUMB_JSON_LD = {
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
      name: "Terms of Service",
      item: "https://skillduel.xyz/terms",
    },
  ],
};

export default function TermsPage() {
  return (
    <div
      data-surface="concrete"
      className="flex min-h-screen flex-col bg-[var(--sd-bg)] text-[var(--sd-ink)]"
      style={{ fontFamily: "var(--sd-font-body)" }}
    >
      <JsonLd data={TERMS_BREADCRUMB_JSON_LD} />
      <TopNav variant="light" />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-[920px]">
          <header className="border-b border-[var(--sd-border)] pb-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-butter-border)] bg-[var(--sd-butter-bg)] px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-butter-ink)]">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Last updated: December 2026
            </span>
            <h1
              className="mt-4 text-[clamp(2rem,3.6vw,2.9rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Terms of Service
            </h1>
            <p className="mt-3 max-w-[66ch] text-[0.96875rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              By accessing or using SkillDuel (skillduel.xyz), operated by Codebyte Labs, you agree to these terms covering Live Preview access, skill-only competition, fair play verification, and intellectual property.
            </p>
          </header>

          <div className="mt-8 space-y-5">
            <section className="rounded-[24px] border border-[var(--sd-butter-border)] border-b-[4px] bg-[var(--sd-butter-bg)] p-6 sm:p-7">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--sd-butter-border)] bg-white text-[var(--sd-butter-ink)]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    className="text-[1.25rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    1. Live Preview Status
                  </h2>
                  <p className="mt-2 text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                    SkillDuel is currently operating in <strong className="text-[var(--sd-ink)]">Live Preview</strong> with{" "}
                    <span className="sd-tabular font-bold text-[var(--sd-ink)]">$0</span> live
                    charges today. Features, arena rotations, rating calibration parameters, and
                    verification tooling may evolve while we gather player and hiring team feedback.
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-[var(--sd-surface)] p-6 sm:p-7">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--sd-peach-border)] bg-[var(--sd-peach-bg)] text-[var(--sd-peach-ink)]">
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    className="text-[1.25rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    2. Zero Gambling &amp; Subscription Model
                  </h2>
                  <p className="mt-2 text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                    SkillDuel is strictly skill-based competition with{" "}
                    <strong className="text-[var(--sd-ink)]">zero player cash wagers</strong>, zero
                    entry-fee prize pools funded by players, and zero betting mechanics. Any future
                    tournament awards are sponsor-funded skill prizes.
                  </p>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-[16px] border border-[var(--sd-border)] bg-[var(--sd-bg)] p-4">
                      <div className="text-[0.75rem] font-bold text-[var(--sd-ink-muted)]">
                        Player Pro (Planned)
                      </div>
                      <div
                        className="sd-tabular mt-1 text-[1.25rem] font-extrabold text-[var(--sd-ink)]"
                        style={{ fontFamily: "var(--sd-font-display)" }}
                      >
                        $9/mo
                      </div>
                      <div className="mt-0.5 text-[0.75rem] text-[var(--sd-ink-subtle)]">
                        $0 charged in Live Preview
                      </div>
                    </div>
                    <div className="rounded-[16px] border border-[var(--sd-border)] bg-[var(--sd-bg)] p-4">
                      <div className="text-[0.75rem] font-bold text-[var(--sd-ink-muted)]">
                        Scout Starter (Planned)
                      </div>
                      <div
                        className="sd-tabular mt-1 text-[1.25rem] font-extrabold text-[var(--sd-ink)]"
                        style={{ fontFamily: "var(--sd-font-display)" }}
                      >
                        $499/mo
                      </div>
                      <div className="mt-0.5 text-[0.75rem] text-[var(--sd-ink-subtle)]">
                        $0 charged in Live Preview
                      </div>
                    </div>
                    <div className="rounded-[16px] border border-[var(--sd-border)] bg-[var(--sd-bg)] p-4">
                      <div className="text-[0.75rem] font-bold text-[var(--sd-ink-muted)]">
                        Scout Growth (Planned)
                      </div>
                      <div
                        className="sd-tabular mt-1 text-[1.25rem] font-extrabold text-[var(--sd-ink)]"
                        style={{ fontFamily: "var(--sd-font-display)" }}
                      >
                        $1,299/mo
                      </div>
                      <div className="mt-0.5 text-[0.75rem] text-[var(--sd-ink-subtle)]">
                        $0 charged in Live Preview
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-[0.85rem] text-[var(--sd-ink-muted)]">
                    Zero cards are charged during Live Preview. Any future paid subscription will
                    require explicit enrollment and advance billing terms.
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-[24px] border border-[var(--sd-mint-border)] border-b-[4px] bg-[var(--sd-mint-bg)] p-6 sm:p-7">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--sd-mint-border)] bg-white text-[var(--sd-mint-ink)]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    className="text-[1.25rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    3. Fair Play &amp; Unrated Settlement
                  </h2>
                  <p className="mt-2 text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                    Every ranked submission is re-executed and hashed on our server. Client-side
                    sandbox output is provided purely for instant feedback; server-side
                    deterministic verification is authoritative for match outcomes, Match Proof
                    Receipts, and OpenSkill / Elo updates.
                  </p>
                  <p className="mt-2.5 text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                    Automated integrity checks evaluate paste, focus, cadence, and replay telemetry
                    signals. Unusual patterns settle calmly as{" "}
                    <strong className="text-[var(--sd-ink)]">Unrated (0 Elo change)</strong> with a
                    clear breakdown rather than issuing unfair first-flag bans. Repeated or
                    intentional abuse, automation, or unauthorized access to platform services may
                    result in account restriction.
                  </p>
                  <p className="mt-3 text-[0.85rem] text-[var(--sd-ink-muted)]">
                    Review the full scoring thresholds on our{" "}
                    <Link
                      href="/verification"
                      className="font-bold text-[var(--sd-mint-ink)] underline underline-offset-2"
                    >
                      Verification &amp; Integrity
                    </Link>{" "}
                    page and data handling rules in our{" "}
                    <Link
                      href="/privacy"
                      className="font-bold text-[var(--sd-mint-ink)] underline underline-offset-2"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-[var(--sd-surface)] p-6 sm:p-7">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--sd-sky-border)] bg-[var(--sd-sky-bg)] text-[var(--sd-sky-ink)]">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    className="text-[1.25rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    4. Intellectual Property &amp; Contact
                  </h2>
                  <p className="mt-2 text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                    All SkillDuel platform code, puzzles, test suites, brand marks, and media are
                    proprietary to{" "}
                    <a
                      href="https://codebytelabs.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[var(--sd-ink)] underline decoration-[var(--sd-border-strong)]/30 underline-offset-2"
                    >
                      Codebyte Labs
                    </a>{" "}
                    (codebytelabs.com). Do not redistribute, scrape, or republish arena tasks or
                    branding without prior written permission.
                  </p>
                  <p className="mt-2.5 text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                    Questions about these terms can be sent to{" "}
                    <a
                      href="mailto:founder@codebytelabs.com"
                      className="font-bold text-[var(--sd-accent-text)] underline underline-offset-2"
                    >
                      founder@codebytelabs.com
                    </a>
                    .
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
