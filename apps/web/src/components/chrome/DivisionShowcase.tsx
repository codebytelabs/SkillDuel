import Link from "next/link";
import { Clock, ScanEye, ShieldCheck } from "lucide-react";

interface DivisionTier {
  name: string;
  eloBand: string;
  cardClass: string;
  pillClass: string;
  badgeColor: string;
  accentColor: string;
  fillColor: string;
  rankIndex: number;
  highlight?: boolean;
}

const DIVISIONS: readonly DivisionTier[] = [
  {
    name: "Bronze",
    eloBand: "< 1050",
    cardClass: "border-[#E5CFC0] bg-white",
    pillClass: "bg-[#FBF1EA] text-[#7C4A26]",
    badgeColor: "#A9744F",
    accentColor: "#7C4A26",
    fillColor: "#FBF1EA",
    rankIndex: 1,
  },
  {
    name: "Silver",
    eloBand: "1050+",
    cardClass: "border-[#D8DFE8] bg-white",
    pillClass: "bg-[#F1F5F9] text-[#475569]",
    badgeColor: "#64748B",
    accentColor: "#475569",
    fillColor: "#F1F5F9",
    rankIndex: 2,
  },
  {
    name: "Gold",
    eloBand: "1250+",
    cardClass: "border-[#F0D68A] bg-white",
    pillClass: "bg-[#FEF6DA] text-[#92400E]",
    badgeColor: "#CA8A04",
    accentColor: "#92400E",
    fillColor: "#FEF6DA",
    rankIndex: 3,
  },
  {
    name: "Platinum",
    eloBand: "1500+",
    cardClass: "border-[#C2D8FF] bg-white",
    pillClass: "bg-[#EEF4FF] text-[#1D4ED8]",
    badgeColor: "#2563EB",
    accentColor: "#1D4ED8",
    fillColor: "#EEF4FF",
    rankIndex: 4,
  },
  {
    name: "Master",
    eloBand: "1750+",
    cardClass: "border-[#B5E8CE] bg-white",
    pillClass: "bg-[#EBF9F2] text-[#047857]",
    badgeColor: "#059669",
    accentColor: "#047857",
    fillColor: "#EBF9F2",
    rankIndex: 5,
  },
  {
    name: "Champion",
    eloBand: "2000+",
    cardClass: "border-[#D9A72A] bg-[#FFFBEB]",
    pillClass: "bg-[#FDE68A] text-[#78350F]",
    badgeColor: "#B45309",
    accentColor: "#78350F",
    fillColor: "#FEF3C7",
    rankIndex: 6,
    highlight: true,
  },
];

const FAIRNESS_PILLS = [
  { label: "Calibrated Ghost Match", icon: Clock, colorClass: "text-[var(--sd-accent-text)]" },
  { label: "rrweb Integrity >= 0.80", icon: ScanEye, colorClass: "text-[var(--sd-verified)]" },
  { label: "Ed25519 Signed Proof", icon: ShieldCheck, colorClass: "text-[var(--sd-champion)]" },
] as const;

function DivisionEmblem({ tier }: { tier: DivisionTier }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={40}
      height={40}
      fill="none"
      aria-hidden="true"
      className="h-10 w-10 shrink-0"
    >
      <path
        d="M24 3L41 11V25.5C41 35 33.4 41.9 24 45C14.6 41.9 7 35 7 25.5V11L24 3Z"
        fill={tier.fillColor}
        stroke={tier.badgeColor}
        strokeWidth={tier.highlight ? "2.4" : "1.8"}
        strokeLinejoin="round"
      />
      <path
        d="M24 9L35.5 14.5V24.6C35.5 31 30.3 35.8 24 38.4C17.7 35.8 12.5 31 12.5 24.6V14.5L24 9Z"
        fill="#FFFFFF"
        stroke={tier.accentColor}
        strokeWidth="1"
        strokeLinejoin="round"
        opacity="0.7"
      />
      {tier.rankIndex >= 1 ? (
        <path
          d="M17.5 29L24 23.5L30.5 29"
          stroke={tier.badgeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
      {tier.rankIndex >= 3 ? (
        <path
          d="M17.5 22.5L24 17L30.5 22.5"
          stroke={tier.badgeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
      {tier.rankIndex >= 5 ? (
        <circle cx="24" cy="13.5" r="2.2" fill={tier.badgeColor} />
      ) : null}
    </svg>
  );
}

export function DivisionShowcase() {
  return (
    <section
      data-surface="concrete"
      aria-labelledby="divisions-heading"
      className="bg-[var(--sd-bg)] text-[var(--sd-ink)]"
    >
      <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="rounded-[28px] border border-[var(--sd-butter-border)] border-b-[4px] bg-[var(--sd-butter-bg)] p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left 7 Columns: 6 Rounded Pastel Division Shields + Fairness Bar */}
            <div className="lg:col-span-7">
              <h2
                id="divisions-heading"
                className="text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                Earned Divisions. Verified Proof.
              </h2>
              <p className="mt-3 max-w-[54ch] text-[0.95rem] leading-[1.58] text-[var(--sd-ink-muted)]">
                Every finished duel re-verifies deterministic stage hashes on the
                server before updating your OpenSkill Display Elo and printing a
                signed Calibration Slip.
              </p>

              <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {DIVISIONS.map((tier) => (
                  <div
                    key={tier.name}
                    className={`flex items-center gap-3 rounded-[18px] border border-b-[3px] px-3.5 py-3 shadow-[0_2px_6px_-4px_rgba(28,25,23,0.12)] ${tier.cardClass}`}
                  >
                    <DivisionEmblem tier={tier} />
                    <div className="min-w-0">
                      <div
                        className="truncate text-[0.95rem] font-extrabold leading-tight text-[var(--sd-ink)]"
                        style={{ fontFamily: "var(--sd-font-display)" }}
                      >
                        {tier.name}
                      </div>
                      <span
                        className={`sd-tabular mt-1 inline-block rounded-full px-2 py-0.5 text-[0.6875rem] font-bold leading-none ${tier.pillClass}`}
                      >
                        {tier.eloBand} Elo
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                {FAIRNESS_PILLS.map((pill) => {
                  const Icon = pill.icon;
                  return (
                    <span
                      key={pill.label}
                      className="sd-tabular inline-flex items-center gap-2 rounded-full border border-[var(--sd-butter-border)] bg-[var(--sd-surface)] px-3.5 py-1.5 text-[0.75rem] font-semibold text-[var(--sd-ink)]"
                    >
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 ${pill.colorClass}`}
                        aria-hidden="true"
                      />
                      {pill.label}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Right 5 Columns: Live Dark Satori Calibration Slip in Rounded Pastel Frame */}
            <div className="lg:col-span-5">
              <div className="rounded-[24px] border border-[var(--sd-butter-border)] border-b-[4px] bg-[var(--sd-surface)] p-2.5 shadow-[0_18px_40px_-24px_rgba(28,25,23,0.18)]">
                <div className="mb-2 flex items-center justify-between px-2 pt-1 text-[0.75rem]">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[var(--sd-verified)]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Calibration Slip
                  </span>
                  <span className="sd-tabular rounded-full bg-[var(--sd-butter-bg)] px-2.5 py-0.5 text-[0.6875rem] font-bold text-[var(--sd-butter-ink)]">
                    Sample Rank Card
                  </span>
                </div>

                <div className="overflow-hidden rounded-[16px] border border-[var(--sd-ide-border)] bg-[var(--sd-ide-bg)] p-2">
                  <img
                    src="/api/og/rank-card?demo=1"
                    alt="SkillDuel Verified Calibration Slip Rank Card"
                    width={1200}
                    height={630}
                    className="block h-auto w-full rounded-[10px]"
                  />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 px-2 pb-1">
                  <a
                    href="/api/og/rank-card?demo=1"
                    target="_blank"
                    rel="noreferrer"
                    title="Open a sample SkillDuel Calibration Slip PNG rank card in a new tab"
                    className="text-[0.8125rem] font-semibold text-[var(--sd-ink-muted)] underline decoration-[var(--sd-border-strong)]/25 underline-offset-4 transition-colors duration-[var(--sd-dur-fast)] hover:text-[var(--sd-ink)]"
                  >
                    Preview Sample Card (PNG)
                  </a>

                  <Link
                    href="/arena/bug-hunt?mode=daily"
                    title="Play today's Bug Hunt Daily Duel to earn your verified Calibration Slip"
                    className="text-[0.8125rem] font-extrabold text-[var(--sd-accent-text)] underline decoration-[var(--sd-accent)]/40 underline-offset-4 transition-colors duration-[var(--sd-dur-fast)] hover:text-[#9A3412]"
                  >
                    Play to Earn Yours
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
