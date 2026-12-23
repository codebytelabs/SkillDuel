import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import { LandingHero } from "@/components/chrome/LandingHero";
import { DivisionShowcase } from "@/components/chrome/DivisionShowcase";

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#0D0E12] text-[#F3F3EF]">
      <TopNav variant="dark" />

      <main>
        {/* Section 1: High-Voltage Dark Stadium Hero + Director's Cut Stage */}
        <LandingHero />

        {/* Section 2: Asymmetric 12-Col Machined Double-Bezel Bento Arena Bays */}
        <section
          data-surface="graphite"
          aria-labelledby="arenas-heading"
          className="border-t border-white/[0.08] bg-[#0D0E12]"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="flex flex-wrap items-baseline justify-between gap-4 pb-8">
              <h2
                id="arenas-heading"
                className="text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#F3F3EF]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                Three Arenas. Separate Ladders.
              </h2>
              <Link
                href="/arena"
                className="inline-flex items-center text-[0.875rem] font-semibold text-[#FF5E1A] underline decoration-[#FF4D00]/40 underline-offset-4 transition-colors duration-[var(--sd-dur-fast)] hover:text-[#FF8A5B] hover:decoration-[#FF5E1A]"
              >
                Open Arena picker
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Bay 1 (7 Cols): SQL Speedrun */}
              <article className="rounded-[18px] border border-white/10 bg-white/[0.04] p-2 lg:col-span-7">
                <div className="flex h-full flex-col justify-between rounded-[12px] border border-white/[0.08] bg-[#111215] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="sd-tabular rounded-[4px] border border-[#14C58A]/35 bg-[#14C58A]/10 px-2 py-0.5 text-[0.75rem] font-semibold text-[#14C58A]">
                        1.2ms PGlite WASM
                      </span>
                      <span className="sd-tabular text-[0.75rem] text-[#A0A5B1]">
                        180s / 3 Stages
                      </span>
                    </div>

                    <h3
                      className="mt-4 text-[1.625rem] font-bold tracking-[-0.025em] text-[#F3F3EF]"
                      style={{ fontFamily: "var(--sd-font-display)" }}
                    >
                      SQL Speedrun
                    </h3>
                    <p className="mt-2 max-w-[52ch] text-[0.9375rem] leading-[1.55] text-[#A0A5B1]">
                      Write exact PostgreSQL queries across normalized schemas. Instant
                      local execution with deterministic hash checks on the server.
                    </p>

                    {/* Live-styled Postgres snippet + split-sector bar */}
                    <div className="mt-5 overflow-hidden rounded-[8px] border border-white/[0.08] bg-[#0B0C0F]">
                      <div className="sd-tabular overflow-x-auto px-4 py-3.5 text-[0.8125rem] leading-[1.6] font-mono">
                        <div className="min-w-[300px] whitespace-pre text-[#F3F3EF]">
                          <span className="text-[#FF8A5B]">SELECT</span> tier,{" "}
                          <span className="text-[#7CC4FA]">COUNT</span>(*) <span className="text-[#FF8A5B]">AS</span> n{" "}
                          <span className="text-[#FF8A5B]">FROM</span> duels{" "}
                          <span className="text-[#FF8A5B]">WHERE</span> rated = <span className="text-[#14C58A]">true</span>
                          {"\n"}
                          <span className="text-[#FF8A5B]">GROUP BY</span> tier{" "}
                          <span className="text-[#FF8A5B]">ORDER BY</span> n <span className="text-[#FF8A5B]">DESC</span>;
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-[#15171D] px-4 py-2 text-[0.75rem]">
                        <div className="sd-tabular flex items-center gap-3 text-[0.75rem]">
                          <span className="font-semibold text-[#14C58A]">S1 PASS</span>
                          <span className="font-semibold text-[#FF5E1A]">S2 LIVE</span>
                          <span className="text-[#A0A5B1]">S3 LOCKED</span>
                        </div>
                        <div className="flex items-center gap-1.5" aria-hidden="true">
                          <span className="h-1.5 w-8 rounded-[2px] bg-[#14C58A]" />
                          <span className="h-1.5 w-8 rounded-[2px] bg-[#FF4D00]" />
                          <span className="h-1.5 w-8 rounded-[2px] border border-white/20" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6">
                    <Link
                      href="/arena/sql-speedrun"
                      className="group inline-flex h-10 items-center justify-center gap-2.5 rounded-full bg-[#FF4D00] pl-4 pr-1.5 text-[0.875rem] font-bold text-[#111214] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FF5E1A] active:scale-[0.98]"
                    >
                      <span>Enter SQL Arena</span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#111214]/15 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5">
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  </div>
                </div>
              </article>

              {/* Bay 2 (5 Cols): AI vs Real Forensics */}
              <article className="rounded-[18px] border border-white/10 bg-white/[0.04] p-2 lg:col-span-5">
                <div className="flex h-full flex-col justify-between rounded-[12px] border border-white/[0.08] bg-[#111215] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="sd-tabular rounded-[4px] border border-[#FF4D00]/40 bg-[#FF4D00]/10 px-2 py-0.5 text-[0.75rem] font-semibold text-[#FF5E1A]">
                        12s / round · Mobile Ready
                      </span>
                      <span className="sd-tabular text-[0.75rem] text-[#A0A5B1]">
                        120s / 5 Rounds
                      </span>
                    </div>

                    <h3
                      className="mt-4 text-[1.625rem] font-bold tracking-[-0.025em] text-[#F3F3EF]"
                      style={{ fontFamily: "var(--sd-font-display)" }}
                    >
                      AI vs Real Forensics
                    </h3>
                    <p className="mt-2 text-[0.9375rem] leading-[1.55] text-[#A0A5B1]">
                      Pin lighting glitches, garbled typography, and audio artifacts
                      faster than your opponent.
                    </p>

                    <div className="relative mt-5 overflow-hidden rounded-[8px] border border-white/[0.08] bg-[#0B0C0F]">
                      <img
                        src="/assets/forensics/photo-cafe-ai.jpg"
                        alt="Cafe interior forensics image for AI vs Real arena"
                        width={640}
                        height={360}
                        className="block h-[148px] w-full object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute right-[24%] top-[24%] h-12 w-12 rounded-[4px] border-2 border-[#FF4D00] shadow-[0_0_0_1px_rgba(17,18,21,0.8)]"
                      >
                        <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-[#FF4D00]/80" />
                        <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-[#FF4D00]/80" />
                      </div>
                    </div>
                  </div>

                  <div className="mt-6">
                    <Link
                      href="/arena/ai-vs-real"
                      className="group inline-flex h-10 items-center justify-center gap-2.5 rounded-full border border-white/20 bg-white/[0.06] pl-4 pr-1.5 text-[0.875rem] font-semibold text-[#F3F3EF] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:border-white/35 hover:bg-white/[0.11] active:scale-[0.98]"
                    >
                      <span>Enter Forensics</span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/10 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5">
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  </div>
                </div>
              </article>

              {/* Bay 3 (12 Cols Split Horizontal): Bug Hunt */}
              <article className="rounded-[18px] border border-white/10 bg-white/[0.04] p-2 lg:col-span-12">
                <div className="grid grid-cols-1 items-center gap-6 rounded-[12px] border border-white/[0.08] bg-[#111215] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.10)] lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="sd-tabular rounded-[4px] border border-[#14C58A]/35 bg-[#14C58A]/10 px-2 py-0.5 text-[0.75rem] font-semibold text-[#14C58A]">
                        Isolated JS Worker · 2s watchdog
                      </span>
                      <span className="sd-tabular text-[0.75rem] text-[#A0A5B1]">
                        180s / 3 Stages
                      </span>
                    </div>

                    <h3
                      className="mt-4 text-[1.625rem] font-bold tracking-[-0.025em] text-[#F3F3EF]"
                      style={{ fontFamily: "var(--sd-font-display)" }}
                    >
                      Bug Hunt
                    </h3>
                    <p className="mt-2 max-w-[46ch] text-[0.9375rem] leading-[1.55] text-[#A0A5B1]">
                      Diagnose boundary errors, stale state, and interval merges in
                      deterministic JavaScript functions against the clock.
                    </p>

                    <div className="mt-6">
                      <Link
                        href="/arena/bug-hunt"
                        className="group inline-flex h-10 items-center justify-center gap-2.5 rounded-full border border-white/20 bg-white/[0.06] pl-4 pr-1.5 text-[0.875rem] font-semibold text-[#F3F3EF] transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:border-white/35 hover:bg-white/[0.11] active:scale-[0.98]"
                      >
                        <span>Enter Bug Hunt</span>
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/10 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5">
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </Link>
                    </div>
                  </div>

                  {/* Right 7 Cols: Razor-clean failing-to-passing unit test terminal strip */}
                  <div className="overflow-hidden rounded-[8px] border border-white/[0.08] bg-[#0B0C0F] lg:col-span-7">
                    <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#15171D] px-4 py-2 text-[0.75rem]">
                      <span className="sd-tabular font-semibold text-[#A0A5B1]">
                        ASSERTION RUNNER // window-boundary.test.js
                      </span>
                      <span className="sd-tabular font-semibold text-[#14C58A]">
                        3/3 assertions passed · 4ms
                      </span>
                    </div>
                    <div className="sd-tabular space-y-2 overflow-x-auto px-4 py-4 font-mono text-[0.8125rem] leading-[1.5]">
                      <div className="min-w-[320px] rounded-[4px] bg-[#261414] px-3 py-1.5 text-[#FF8A8A]">
                        - FAIL countRecent([100], 200, 100): expected 1, received 0
                      </div>
                      <div className="min-w-[320px] rounded-[4px] bg-[#11261E] px-3 py-1.5 text-[#14C58A]">
                        + PASS countRecent([100], 200, 100) === 1 (inclusive lower bound)
                      </div>
                      <div className="min-w-[320px] rounded-[4px] bg-[#11261E] px-3 py-1.5 text-[#14C58A]">
                        + PASS countRecent([200], 200, 100) === 1 (inclusive upper bound)
                      </div>
                      <div className="min-w-[320px] rounded-[4px] bg-[#11261E] px-3 py-1.5 text-[#14C58A]">
                        + PASS countRecent([99, 201], 200, 100) === 0 (outside window)
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Section 3: Earned Divisions, Swiss Badges & Collectible Satori Rank Card */}
        <DivisionShowcase />

        {/* Section 4: High-Contrast Surface Flip -> Daylight Concrete B2B Talent Radar */}
        <section
          data-surface="concrete"
          aria-labelledby="b2b-bridge-heading"
          className="border-t border-[var(--sd-border)] bg-[#F3F3EF] text-[#111214]"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-[60ch]">
                <h2
                  id="b2b-bridge-heading"
                  className="text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#111214]"
                  style={{ fontFamily: "var(--sd-font-display)" }}
                >
                  Skip 5,000 AI Resumes. Scout Verified Champions.
                </h2>
                <p className="mt-3 text-[1rem] leading-[1.55] text-[#4B4F58]">
                  Watch 30-second rrweb Skill Reels from opt-in players and send
                  double-opt-in Scout Intros with an upfront compensation band.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/b2b/radar"
                  className="group inline-flex h-11 shrink-0 items-center justify-center gap-2.5 rounded-full bg-[#111214] pl-5 pr-2 text-[0.9375rem] font-semibold text-[#F3F3EF] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#23262C] active:scale-[0.98]"
                >
                  <span>Open Talent Radar</span>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/25 transition-transform duration-[var(--sd-dur-fast)] ease-[var(--sd-ease-out)] group-hover:translate-x-0.5">
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
                <Link
                  href="/settings"
                  className="inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-[#D2D2CA] bg-white px-5 text-[0.875rem] font-semibold text-[#111214] transition-colors duration-[var(--sd-dur-fast)] hover:border-[#111214]"
                >
                  Opt In at /settings
                </Link>
              </div>
            </div>

            {/* Authentic Candidate #9F4A Preview Strip */}
            <div className="mt-8 overflow-hidden rounded-[12px] border border-[#D2D2CA] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D2D2CA] bg-[#E7E7E1] px-5 py-2.5 text-[0.75rem]">
                <span className="sd-tabular font-semibold text-[#111214]">
                  RADAR PREVIEW // PSEUDONYMOUS PROFILE
                </span>
                <span className="sd-tabular rounded-full border border-[#111214]/20 bg-white px-2.5 py-0.5 font-semibold text-[#4B4F58]">
                  Demo Profile Fixture
                </span>
              </div>

              <div className="grid grid-cols-1 items-center gap-4 px-5 py-5 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1.1fr]">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="sd-tabular inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] border border-[#D2D2CA] bg-[#F3F3EF] text-[0.75rem] font-bold text-[#111214]"
                  >
                    9F4A
                  </span>
                  <div>
                    <div className="text-[0.9375rem] font-bold text-[#111214]">
                      Candidate #9F4A
                    </div>
                    <div className="sd-tabular text-[0.75rem] text-[#4B4F58]">
                      sql-speedrun · Open to intros
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-[0.75rem] text-[#4B4F58]">Verified Rating</div>
                  <div className="sd-tabular text-[0.9375rem] font-bold text-[#111214]">
                    1842 Elo · <span className="text-[#8F6812]">Master</span>
                  </div>
                </div>

                <div>
                  <div className="text-[0.75rem] text-[#4B4F58]">Replay Proof</div>
                  <div className="text-[0.875rem] font-semibold text-[#111214]">
                    30s rrweb Skill Reel
                  </div>
                </div>

                <div>
                  <div className="text-[0.75rem] text-[#4B4F58]">Cryptographic Check</div>
                  <div className="inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-[#0B7A55]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Ed25519 Verified
                  </div>
                </div>

                <div>
                  <div className="text-[0.75rem] text-[#4B4F58]">Upfront Comp Band</div>
                  <div className="sd-tabular inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-[#111214]">
                    <CheckCircle2 className="h-4 w-4 text-[#0B7A55]" aria-hidden="true" />
                    $185k-$220k
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer
        data-surface="graphite"
        className="border-t border-white/[0.08] bg-[#0D0E12] text-[#A0A5B1]"
      >
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-4 px-4 py-7 text-[0.8125rem] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span
              className="font-bold text-[#F3F3EF]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              SkillDuel
            </span>
            <span className="sd-tabular">skillduel.xyz</span>
            <span>Subscription-only competition. Zero player cash wagers.</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link href="/arena" className="transition-colors hover:text-[#F3F3EF]">
              Arenas
            </Link>
            <Link href="/b2b/radar" className="transition-colors hover:text-[#F3F3EF]">
              B2B Radar
            </Link>
            <Link href="/settings" className="transition-colors hover:text-[#F3F3EF]">
              Settings
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
