import Link from "next/link";
import { Clock, ScanEye, ShieldCheck } from "lucide-react";

interface DivisionTier {
  name: string;
  eloBand: string;
  borderClass: string;
  badgeColor: string;
  accentColor: string;
  rankIndex: number;
  highlight?: boolean;
}

const DIVISIONS: readonly DivisionTier[] = [
  {
    name: "Bronze",
    eloBand: "< 1050",
    borderClass: "border-[#A9744F]/35",
    badgeColor: "#A9744F",
    accentColor: "#6B462B",
    rankIndex: 1,
  },
  {
    name: "Silver",
    eloBand: "1050+",
    borderClass: "border-[#B8C0CC]/35",
    badgeColor: "#B8C0CC",
    accentColor: "#6C7382",
    rankIndex: 2,
  },
  {
    name: "Gold",
    eloBand: "1250+",
    borderClass: "border-[#D4A33A]/40",
    badgeColor: "#D4A33A",
    accentColor: "#8A6518",
    rankIndex: 3,
  },
  {
    name: "Platinum",
    eloBand: "1500+",
    borderClass: "border-[#8CD3E0]/40",
    badgeColor: "#8CD3E0",
    accentColor: "#3A7B88",
    rankIndex: 4,
  },
  {
    name: "Master",
    eloBand: "1750+",
    borderClass: "border-[#14C58A]/45",
    badgeColor: "#14C58A",
    accentColor: "#0B7A55",
    rankIndex: 5,
  },
  {
    name: "Champion",
    eloBand: "2000+",
    borderClass: "border-[#E0B145]/70",
    badgeColor: "#E0B145",
    accentColor: "#8F6812",
    rankIndex: 6,
    highlight: true,
  },
];

const FAIRNESS_PILLS = [
  { label: "8s Verified Ghost", icon: Clock, colorClass: "text-[#FF5E1A]" },
  { label: "rrweb Integrity >= 0.80", icon: ScanEye, colorClass: "text-[#14C58A]" },
  { label: "Ed25519 Signed Proof", icon: ShieldCheck, colorClass: "text-[#E0B145]" },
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
      {/* Outer Swiss Shield Polygon */}
      <path
        d="M24 3L41 11V25.5C41 35 33.4 41.9 24 45C14.6 41.9 7 35 7 25.5V11L24 3Z"
        fill="#0D0E12"
        stroke={tier.badgeColor}
        strokeWidth={tier.highlight ? "2.25" : "1.5"}
      />
      {/* Inner recessed geometric bevel */}
      <path
        d="M24 8.5L36 14.2V24.8C36 31.4 30.6 36.4 24 39C17.4 36.4 12 31.4 12 24.8V14.2L24 8.5Z"
        fill="#16181F"
        stroke={tier.accentColor}
        strokeWidth="1"
      />
      {/* Caliper tier chevrons / bars */}
      {tier.rankIndex >= 1 ? (
        <path
          d="M17.5 29L24 23.5L30.5 29"
          stroke={tier.badgeColor}
          strokeWidth="2"
          strokeLinecap="square"
        />
      ) : null}
      {tier.rankIndex >= 3 ? (
        <path
          d="M17.5 22.5L24 17L30.5 22.5"
          stroke={tier.badgeColor}
          strokeWidth="2"
          strokeLinecap="square"
        />
      ) : null}
      {tier.rankIndex >= 5 ? (
        <circle cx="24" cy="13.5" r="2" fill={tier.badgeColor} />
      ) : null}
      {tier.highlight ? (
        <path
          d="M15 11.5L24 7.2L33 11.5"
          stroke="#F7E19E"
          strokeWidth="1.25"
        />
      ) : null}
    </svg>
  );
}

export function DivisionShowcase() {
  return (
    <section
      data-surface="graphite"
      aria-labelledby="divisions-heading"
      className="border-t border-white/[0.08] bg-[#111215] text-[#F3F3EF]"
    >
      <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left 7 Columns: 6 Earned Division Shields + Compact Anti-Cheat Bar */}
          <div className="lg:col-span-7">
            <h2
              id="divisions-heading"
              className="text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#F3F3EF]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Earned Divisions. Un-Fakeable Proof.
            </h2>
            <p className="mt-3 max-w-[54ch] text-[0.9375rem] leading-[1.55] text-[#A0A5B1]">
              Every finished duel re-verifies deterministic stage hashes on the server
              before updating your OpenSkill Display Elo and printing a signed
              Calibration Slip.
            </p>

            {/* 6 Geometric Swiss-Emblem Division Badges */}
            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {DIVISIONS.map((tier) => (
                <div
                  key={tier.name}
                  className={`rounded-[14px] border bg-white/[0.03] p-1.5 ${tier.borderClass}`}
                >
                  <div
                    className={`flex items-center gap-3 rounded-[9px] px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${
                      tier.highlight ? "bg-[#1A160D]" : "bg-[#0D0E12]"
                    }`}
                  >
                    <DivisionEmblem tier={tier} />
                    <div className="min-w-0">
                      <div
                        className="truncate text-[0.9375rem] font-bold leading-tight"
                        style={{
                          fontFamily: "var(--sd-font-display)",
                          color: tier.highlight ? "#E0B145" : "#F3F3EF",
                        }}
                      >
                        {tier.name}
                      </div>
                      <div className="sd-tabular mt-0.5 text-[0.75rem] text-[#A0A5B1]">
                        {tier.eloBand} Elo
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Compact 3-Pill Anti-Cheat & Fairness Bar */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              {FAIRNESS_PILLS.map((pill) => {
                const Icon = pill.icon;
                return (
                  <span
                    key={pill.label}
                    className="sd-tabular inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[0.75rem] font-medium text-[#F3F3EF]"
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

          {/* Right 5 Columns: Live Collectible Satori Calibration Slip */}
          <div className="lg:col-span-5">
            <div className="rounded-[18px] bg-white/[0.04] p-2 shadow-[0_0_0_1px_rgba(255,255,255,0.10),0_28px_64px_-24px_rgba(0,0,0,0.8)] transition-[box-shadow] duration-[var(--sd-dur-base)] ease-[var(--sd-ease-out)] hover:shadow-[0_0_0_1px_rgba(255,94,26,0.45),0_28px_64px_-24px_rgba(0,0,0,0.9)]">
              <div className="overflow-hidden rounded-[12px] bg-[#0B0C0F] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_0_0_1px_rgba(255,255,255,0.08)]">
                <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#15171D] px-4 py-2 text-[0.75rem]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#14C58A]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Satori Calibration Slip
                  </span>
                  <span className="sd-tabular text-[#A0A5B1]">DEMO FIXTURE</span>
                </div>

                <div className="bg-[#0B0C0F] p-2">
                  <img
                    src="/api/og/rank-card?demo=1"
                    alt="SkillDuel Verified Calibration Slip Rank Card"
                    width={1200}
                    height={630}
                    className="block h-auto w-full rounded-[8px]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#15171D] px-4 py-3">
                  <a
                    href="/api/og/rank-card?demo=1"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[0.8125rem] font-medium text-[#A0A5B1] underline decoration-white/25 underline-offset-4 transition-colors duration-[var(--sd-dur-fast)] hover:text-[#F3F3EF]"
                  >
                    Inspect Live Receipt
                  </a>

                  <Link
                    href="/arena/sql-speedrun?mode=daily"
                    className="text-[0.8125rem] font-bold text-[#FF5E1A] underline decoration-[#FF4D00]/40 underline-offset-4 transition-colors duration-[var(--sd-dur-fast)] hover:text-[#FF8A5B] hover:decoration-[#FF5E1A]"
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
