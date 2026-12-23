import type { Metadata } from "next";
import Link from "next/link";
import {
  Clock,
  Database,
  EyeOff,
  Mail,
  ShieldCheck,
  Trash2,
  Video,
} from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { JsonLd } from "@/components/seo/JsonLd";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How SkillDuel handles arena-scoped rrweb telemetry, authentication, default-off recruiting visibility, and data deletion requests.",
  alternates: {
    canonical: "/privacy",
  },
};

const PRIVACY_BREADCRUMB_JSON_LD = {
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
      name: "Privacy Policy",
      item: "https://skillduel.xyz/privacy",
    },
  ],
};

const RETENTION_SCHEDULE = [
  {
    category: "Guest duel replay archives (rrweb)",
    retention: "Up to 30 days",
    details: "Deleted automatically after 30 days, or earlier on request.",
  },
  {
    category: "Signed Ed25519 Match Proof Receipts & Rating History",
    retention: "While account is active",
    details:
      "Retained until deletion request so public /v/<id> verification links remain inspectable.",
  },
  {
    category: "Opt-In SkillDuel Scout Reels",
    retention: "Only while opted in",
    details:
      "Visible only while Open to Intros is toggled on in /settings; toggling off immediately removes the profile from /scout.",
  },
  {
    category: "Account & Data Deletion SLA",
    retention: "Within 7 business days",
    details:
      "Requests sent to founder@codebytelabs.com are completed within 7 business days.",
  },
] as const;

const QUICK_SUMMARY = [
  {
    label: "Arena-only recording",
    detail: "rrweb attaches strictly to #skillduel-arena-root during active duels.",
    icon: Video,
    badgeClass: "border-[var(--sd-mint-border)] bg-[var(--sd-mint-bg)] text-[var(--sd-mint-ink)]",
  },
  {
    label: "Default-off recruiting",
    detail: "SkillDuel Scout visibility starts Off until you opt in from Settings.",
    icon: EyeOff,
    badgeClass:
      "border-[var(--sd-lavender-border)] bg-[var(--sd-lavender-bg)] text-[var(--sd-lavender-ink)]",
  },
  {
    label: "One-email deletion",
    detail: "Request export or deletion anytime at founder@codebytelabs.com.",
    icon: Trash2,
    badgeClass: "border-[var(--sd-sky-border)] bg-[var(--sd-sky-bg)] text-[var(--sd-sky-ink)]",
  },
] as const;

export default function PrivacyPage() {
  return (
    <div
      data-surface="concrete"
      className="flex min-h-screen flex-col bg-[var(--sd-bg)] text-[var(--sd-ink)]"
      style={{ fontFamily: "var(--sd-font-body)" }}
    >
      <JsonLd data={PRIVACY_BREADCRUMB_JSON_LD} />
      <TopNav variant="light" />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-[920px]">
          <header className="border-b border-[var(--sd-border)] pb-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-mint-border)] bg-[var(--sd-mint-bg)] px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-mint-ink)]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Last updated: December 2026
            </span>
            <h1
              className="mt-4 text-[clamp(2rem,3.6vw,2.9rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Privacy Policy
            </h1>
            <p className="mt-3 max-w-[66ch] text-[0.96875rem] leading-[1.6] text-[var(--sd-ink-muted)]">
              SkillDuel is operated by Codebyte Labs (Singapore) at skillduel.xyz. We collect the minimum data needed to run fair, replay-verified skill duels and keep your identity private unless you explicitly choose to share it.
            </p>
          </header>

          <section
            aria-label="Privacy summary"
            className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            {QUICK_SUMMARY.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-[20px] border border-[var(--sd-border)] border-b-[3px] bg-[var(--sd-surface)] p-5"
                >
                  <span
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-[12px] border ${item.badgeClass}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2
                    className="mt-3 text-[0.95rem] font-extrabold tracking-[-0.015em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    {item.label}
                  </h2>
                  <p className="mt-1 text-[0.8125rem] leading-[1.5] text-[var(--sd-ink-muted)]">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </section>

          <div className="mt-8 space-y-5">
            <section className="rounded-[24px] border border-[var(--sd-mint-border)] border-b-[4px] bg-[var(--sd-mint-bg)] p-6 sm:p-7">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--sd-mint-border)] bg-white text-[var(--sd-mint-ink)]">
                  <Video className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    className="text-[1.25rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    1. Arena-Scoped Telemetry (rrweb)
                  </h2>
                  <p className="mt-2 text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                    During active matches, SkillDuel records DOM session telemetry using{" "}
                    <code className="sd-tabular rounded bg-white/80 px-1.5 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                      rrweb
                    </code>{" "}
                    so duels can be audited for fair play. Recording is strictly scoped:
                  </p>
                  <ul className="mt-3 space-y-2 text-[0.9rem] leading-[1.55] text-[var(--sd-ink)]">
                    <li className="rounded-[14px] border border-[var(--sd-mint-border)] bg-white/85 px-4 py-2.5">
                      <strong>Container-locked:</strong>{" "}
                      <code className="sd-tabular text-[0.8125rem] font-semibold">rrweb</code>{" "}
                      attaches ONLY to{" "}
                      <code className="sd-tabular text-[0.8125rem] font-semibold">
                        #skillduel-arena-root
                      </code>{" "}
                      during active duels.
                    </li>
                    <li className="rounded-[14px] border border-[var(--sd-mint-border)] bg-white/85 px-4 py-2.5">
                      <strong>Input masking:</strong> Sensitive inputs are masked automatically.
                    </li>
                    <li className="rounded-[14px] border border-[var(--sd-mint-border)] bg-white/85 px-4 py-2.5">
                      <strong>Never site-wide:</strong> We never record outside the arena or on{" "}
                      <code className="sd-tabular text-[0.8125rem] font-semibold">/sign-in</code>,{" "}
                      <code className="sd-tabular text-[0.8125rem] font-semibold">/settings</code>,
                      or account billing pages.
                    </li>
                    <li className="rounded-[14px] border border-[var(--sd-mint-border)] bg-white/85 px-4 py-2.5">
                      <strong>Purpose limitation:</strong> Compressed replay logs are stored solely
                      for integrity scoring and optional opted-in 30-second Skill Reels.
                    </li>
                  </ul>
                  <p className="mt-3 text-[0.85rem] text-[var(--sd-ink-muted)]">
                    See exact integrity deductions on our{" "}
                    <Link
                      href="/verification"
                      className="font-bold text-[var(--sd-mint-ink)] underline underline-offset-2"
                    >
                      How Verification &amp; Integrity Work
                    </Link>{" "}
                    page.
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-[var(--sd-surface)] p-6 sm:p-7">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--sd-sky-border)] bg-[var(--sd-sky-bg)] text-[var(--sd-sky-ink)]">
                  <Database className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    className="text-[1.25rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    2. Authentication &amp; Account Data
                  </h2>
                  <p className="mt-2 text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                    Player accounts and authentication are managed via Supabase Auth for{" "}
                    <span className="sd-tabular font-semibold text-[var(--sd-ink)]">
                      skillduel.xyz
                    </span>{" "}
                    hosted in the Singapore region. When you sign in, we store your email address,
                    public handle, display name, role, and arena rating history.
                  </p>
                  <p className="mt-2.5 text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                    Guest duels require zero account creation and do not require an email address or
                    password to try Bug Hunt, SQL Speedrun, or AI vs Real Forensics.
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-[24px] border border-[var(--sd-lavender-border)] border-b-[4px] bg-[var(--sd-lavender-bg)] p-6 sm:p-7">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--sd-lavender-border)] bg-white text-[var(--sd-lavender-ink)]">
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    className="text-[1.25rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    3. SkillDuel Scout Opt-In Default Off
                  </h2>
                  <p className="mt-2 text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                    Recruiting visibility in SkillDuel Scout defaults strictly to{" "}
                    <strong className="text-[var(--sd-ink)]">Off</strong> for every player account.
                    Creating an account or playing rated matches never lists you for hiring teams.
                  </p>
                  <p className="mt-2.5 text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                    Even when you explicitly enable Scout visibility in{" "}
                    <Link
                      href="/settings"
                      className="font-bold text-[var(--sd-lavender-ink)] underline underline-offset-2"
                    >
                      Settings
                    </Link>
                    , hiring teams only see a pseudonym (such as{" "}
                    <code className="sd-tabular rounded bg-white/80 px-1.5 py-0.5 text-[0.8125rem] font-semibold text-[var(--sd-ink)]">
                      Candidate #XXXX
                    </code>
                    ) and your pinned 30-second Skill Reels until you review their role details and
                    explicitly accept a double-opt-in Scout Intro.
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-[24px] border border-[var(--sd-sky-border)] border-b-[4px] bg-[var(--sd-sky-bg)] p-6 sm:p-7">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--sd-sky-border)] bg-white text-[var(--sd-sky-ink)]">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2
                    className="text-[1.25rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    4. Data Retention Schedule
                  </h2>
                  <p className="mt-2 text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                    Every category of SkillDuel data follows a clear retention limit and removal
                    window.
                  </p>
                  <div className="mt-4 overflow-x-auto rounded-[18px] border border-[var(--sd-sky-border)] bg-white">
                    <table className="w-full min-w-[540px] border-collapse text-left text-[0.875rem]">
                      <thead>
                        <tr className="border-b border-[var(--sd-sky-border)] bg-[#F5F9FF] text-[0.75rem] uppercase tracking-[0.04em] text-[var(--sd-sky-ink)]">
                          <th className="px-4 py-3 font-extrabold">Data Category</th>
                          <th className="px-4 py-3 font-extrabold">Retention Window</th>
                          <th className="px-4 py-3 font-extrabold">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--sd-border)]">
                        {RETENTION_SCHEDULE.map((row) => (
                          <tr key={row.category}>
                            <td className="px-4 py-3.5 font-bold text-[var(--sd-ink)]">
                              {row.category}
                            </td>
                            <td className="sd-tabular whitespace-nowrap px-4 py-3.5 font-bold text-[var(--sd-sky-ink)]">
                              {row.retention}
                            </td>
                            <td className="px-4 py-3.5 text-[var(--sd-ink-muted)]">
                              {row.details}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-[var(--sd-surface)] p-6 sm:p-7">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--sd-butter-border)] bg-[var(--sd-butter-bg)] text-[var(--sd-butter-ink)]">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    className="text-[1.25rem] font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    5. Data Deletion &amp; Contact
                  </h2>
                  <p className="mt-2 text-[0.9375rem] leading-[1.6] text-[var(--sd-ink-muted)]">
                    You can request a full export or permanent deletion of your SkillDuel account,
                    rating profile, or any recorded match replay archive by emailing{" "}
                    <a
                      href="mailto:founder@codebytelabs.com"
                      className="font-bold text-[var(--sd-accent-text)] underline underline-offset-2"
                    >
                      founder@codebytelabs.com
                    </a>{" "}
                    (Codebyte Labs, Singapore). Requests are completed within{" "}
                    <strong className="text-[var(--sd-ink)]">7 business days</strong>.
                  </p>
                  <p className="mt-2 text-[0.85rem] leading-[1.5] text-[var(--sd-ink-subtle)]">
                    Include your SkillDuel handle or account email so we can verify ownership before
                    processing deletion or export requests.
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
