import type { Metadata } from "next";
import {
  ArrowLeft,
  ArrowRight,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
} from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import {
  formatSplitMs,
  loadMatchVerificationData,
} from "@/app/api/og/rank-card/data";
import { VerifyActions } from "./verify-actions";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ matchId: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { matchId } = await params;
  const data = await loadMatchVerificationData(matchId);

  if (!data) {
    return {
      title: "Proof Not Found | SkillDuel",
      description: "Requested Match Proof Receipt could not be located.",
    };
  }

  const deltaLabel =
    !data.rated
      ? "Unrated"
      : data.eloDelta > 0
        ? `+${data.eloDelta} Elo`
        : `${data.eloDelta} Elo`;
  const title = data.isDemo
    ? `${data.arenaTitle} · Sample Calibration Preview (Unsigned) | SkillDuel`
    : `${data.arenaTitle} · ${data.displayElo} Elo (${deltaLabel}) | SkillDuel`;
  const description = data.isDemo
    ? "Sample Calibration Slip illustrating the SkillDuel proof format. Complete any live duel to mint a verifiable Ed25519 Match Proof Receipt."
    : `Solved in ${formatSplitMs(data.solveMs)} with Integrity ${data.integrityScore.toFixed(2)}. View cryptographic Match Proof Receipt and challenge this score.`;
  const ogImage = data.isDemo
    ? "/api/og/rank-card?demo=1&format=og"
    : `/api/og/rank-card?matchId=${encodeURIComponent(data.matchId)}&format=og`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function VerifyMatchPage({ params }: PageProps) {
  const { matchId } = await params;
  const data = await loadMatchVerificationData(matchId);

  if (!data) {
    return (
      <div
        data-surface="concrete"
        className="min-h-screen bg-[var(--sd-bg)] text-[var(--sd-ink)]"
      >
        <TopNav variant="light" />
        <main className="mx-auto flex max-w-[1280px] flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8">
          <section className="rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-6 sm:p-8">
            <h1
              className="text-2xl font-bold tracking-[-0.025em] text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              Match Proof Receipt Not Found
            </h1>
            <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-[var(--sd-ink-muted)]">
              No duel record matched identifier{" "}
              <span className="sd-tabular font-medium text-[var(--sd-ink)]">
                {matchId}
              </span>
              . Check the verification URL or start a fresh 3-minute duel.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="/arena/sql-speedrun"
                className="inline-flex min-h-11 items-center rounded-[var(--sd-radius-sm)] bg-[var(--sd-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--sd-accent-ink)]"
              >
                Play Today&apos;s Duel
              </a>
              <a
                href="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-2.5 text-sm font-medium text-[var(--sd-ink)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Return Home</span>
              </a>
            </div>
          </section>
        </main>
      </div>
    );
  }

  const ogCardPath = data.isDemo
    ? "/api/og/rank-card?demo=1&format=og"
    : `/api/og/rank-card?matchId=${encodeURIComponent(data.matchId)}&format=og`;
  const squareCardPath = data.isDemo
    ? "/api/og/rank-card?demo=1&format=square"
    : `/api/og/rank-card?matchId=${encodeURIComponent(data.matchId)}&format=square`;
  const solveFormatted = formatSplitMs(data.solveMs);
  const deltaFormatted = !data.rated
    ? "Unrated"
    : data.eloDelta > 0
      ? `+${data.eloDelta} ELO`
      : `${data.eloDelta} ELO`;

  const statusMeta = data.isDemo
    ? {
        label: "Sample Calibration Preview (Unsigned)",
        detail:
          "Sample Calibration Slip illustrating the SkillDuel proof format. Not a live player duel and not cryptographically signed. Complete any live duel to mint a verifiable Ed25519 Match Proof Receipt.",
        borderClass: "border-[#FDE68A]",
        bgClass: "bg-[#FEF9EB]",
        textClass: "text-[#92400E]",
        icon: (
          <ShieldQuestion
            className="h-5 w-5 shrink-0 text-[#B45309]"
            aria-hidden="true"
          />
        ),
      }
    : data.receiptState === "verified"
      ? {
          label: "Ed25519 Signature Valid",
          detail: `Verified against server public key${data.verification?.keyId ? ` (${data.verification.keyId})` : ""}.`,
          borderClass: "border-[var(--sd-verified)]",
          bgClass: "bg-[var(--sd-surface)]",
          textClass: "text-[var(--sd-verified)]",
          icon: <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />,
        }
      : data.receiptState === "failed"
        ? {
            label: "Verification Failed",
            detail:
              data.verification?.reason ??
              "Stored receipt signature did not validate against the canonical payload.",
            borderClass: "border-[var(--sd-danger)]",
            bgClass: "bg-[var(--sd-surface)]",
            textClass: "text-[var(--sd-danger)]",
            icon: <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />,
          }
        : {
            label: "Receipt Unsigned",
            detail:
              "This match record does not yet carry a signed Ed25519 Match Proof Receipt.",
            borderClass: "border-[var(--sd-border-strong)]",
            bgClass: "bg-[var(--sd-surface)]",
            textClass: "text-[var(--sd-ink-muted)]",
            icon: <ShieldQuestion className="h-5 w-5 shrink-0" aria-hidden="true" />,
          };

  const jsonPayload = data.isDemo
    ? {
        sample: true,
        verified: false,
        note: "Sample preview card only; complete a live duel to generate an Ed25519-signed Match Proof Receipt.",
      }
    : {
        verification: data.verification ?? {
          valid: false,
          status: data.receiptState,
          authoritativeAlgorithm: "Ed25519",
        },
        receipt: data.receipt,
        payload: data.payload,
      };

  return (
    <div
      data-surface="concrete"
      className="min-h-screen bg-[var(--sd-bg)] text-[var(--sd-ink)]"
    >
      <TopNav variant="light" />
      <main className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h1
                className="text-3xl font-extrabold leading-tight tracking-[-0.03em] text-[var(--sd-ink)] sm:text-4xl"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                {data.arenaTitle} Verification
              </h1>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--sd-ink-muted)]">
                <span>
                  {data.isDemo ? "Preview ID " : "Match ID "}
                  <span className="sd-tabular font-medium text-[var(--sd-ink)]">
                    {data.isDemo ? `${data.shortCode} (sample preview)` : data.matchId}
                  </span>
                </span>
                <a
                  href={`/arena/${data.arenaSlug}`}
                  className="font-medium text-[var(--sd-ink)] underline underline-offset-2 hover:text-[var(--sd-accent-text)]"
                >
                  Enter {data.arenaTitle}
                </a>
              </p>
            </div>

            <div
              role="status"
              className={`inline-flex items-center gap-2 rounded-[var(--sd-radius-pill)] border px-4 py-2 text-sm font-semibold ${statusMeta.bgClass} ${statusMeta.borderClass} ${statusMeta.textClass}`}
            >
              {statusMeta.icon}
              <span>{statusMeta.label}</span>
            </div>
          </div>

          <p className="max-w-[68ch] text-sm leading-relaxed text-[var(--sd-ink-muted)]">
            {statusMeta.detail}
          </p>

          {data.isDemo ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--sd-radius-sm)] border border-[#FDE68A] bg-[#FEF9EB] px-4 py-3 text-sm text-[#78350F]">
              <span>
                This sample calibration preview is unsigned. Play a live duel to mint your own cryptographically signed Ed25519 Match Proof Receipt.
              </span>
              <a
                href="/arena/bug-hunt"
                className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-[var(--sd-radius-sm)] bg-[var(--sd-accent)] px-4 py-2 text-sm font-semibold text-[var(--sd-accent-ink)] transition-opacity duration-150 hover:opacity-90"
              >
                <span>Play Bug Hunt to Mint a Real Signed Receipt</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          ) : null}

          {!data.rated ? (
            <div className="rounded-[var(--sd-radius-sm)] border border-[var(--sd-danger)] bg-[var(--sd-surface)] px-4 py-3 text-sm text-[var(--sd-danger)]">
              <p>
                Integrity score {data.integrityScore.toFixed(2)} (below 0.80 threshold). Matches scoring below 0.80 Integrity settle as Unrated with 0 Elo change so no player is unfairly penalized on a first flag.
              </p>
              <a
                href="/verification"
                className="mt-2 inline-flex items-center gap-1.5 font-semibold text-[var(--sd-ink)] underline underline-offset-2 hover:text-[var(--sd-accent-text)]"
              >
                <span>See how Integrity Scoring works</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          ) : null}

          {data.isGhost ? (
            <div className="rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-3 text-sm text-[var(--sd-ink-muted)]">
              Matched with Calibrated Ghost Benchmark ({data.eloBefore} Elo band, calibrated within +/-150 Elo).
            </div>
          ) : null}

          {data.pqPreviewDisclosure ? (
            <div className="rounded-[var(--sd-radius-sm)] border border-[var(--sd-champion)] bg-[var(--sd-surface)] px-4 py-3 text-sm text-[var(--sd-champion)]">
              <strong className="font-semibold">ML-DSA-65 Hybrid Preview:</strong>{" "}
              {data.pqPreviewDisclosure} Ed25519 remains authoritative.
            </div>
          ) : null}
        </section>

        <section className="overflow-hidden rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[#111215]">
          <img
            src={ogCardPath}
            alt={`SkillDuel Rank Card for ${data.arenaTitle}, ${data.displayElo} Elo, solved in ${solveFormatted}`}
            width={1200}
            height={630}
            className="block h-auto w-full"
          />
        </section>

        <section className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-border)] sm:grid-cols-4">
          <div className="bg-[var(--sd-surface)] p-4">
            <div className="text-xs font-medium text-[var(--sd-ink-muted)]">
              Display Elo
            </div>
            <div className="sd-tabular mt-1 text-2xl font-bold text-[var(--sd-ink)]">
              {data.displayElo}
            </div>
            <div
              className={`sd-tabular mt-0.5 text-xs font-semibold ${
                !data.rated || data.eloDelta < 0
                  ? "text-[var(--sd-danger)]"
                  : data.eloDelta > 0
                    ? "text-[var(--sd-verified)]"
                    : "text-[var(--sd-ink-muted)]"
              }`}
            >
              {deltaFormatted}
            </div>
          </div>

          <div className="bg-[var(--sd-surface)] p-4">
            <div className="text-xs font-medium text-[var(--sd-ink-muted)]">
              Division
            </div>
            <div
              className={`mt-1 text-2xl font-bold ${
                data.division === "Master" || data.division === "Champion"
                  ? "text-[var(--sd-champion)]"
                  : "text-[var(--sd-ink)]"
              }`}
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              {data.division}
            </div>
            <div className="sd-tabular mt-0.5 text-xs text-[var(--sd-ink-muted)]">
              {data.percentileTop !== null ? `Top ${data.percentileTop}%` : "Ladder tracked"}
            </div>
          </div>

          <div className="bg-[var(--sd-surface)] p-4">
            <div className="text-xs font-medium text-[var(--sd-ink-muted)]">
              Total Time
            </div>
            <div className="sd-tabular mt-1 text-2xl font-bold text-[var(--sd-ink)]">
              {solveFormatted}
            </div>
            <div className="sd-tabular mt-0.5 text-xs text-[var(--sd-ink-muted)]">
              {data.stageSplitsMs.map((ms, idx) => `S${idx + 1} ${formatSplitMs(ms)}`).join(" | ")}
            </div>
          </div>

          <div className="bg-[var(--sd-surface)] p-4">
            <div className="text-xs font-medium text-[var(--sd-ink-muted)]">
              Integrity Score
            </div>
            <div
              className={`sd-tabular mt-1 text-2xl font-bold ${
                data.integrityScore >= 0.8
                  ? "text-[var(--sd-verified)]"
                  : "text-[var(--sd-danger)]"
              }`}
            >
              {data.integrityScore.toFixed(2)}
            </div>
            <div className="mt-0.5 text-xs text-[var(--sd-ink-muted)]">
              {data.rated ? "Rated settlement" : "Unrated (<0.80)"}
            </div>
          </div>
        </section>

        <VerifyActions
          matchId={data.isDemo ? data.shortCode : data.matchId}
          arenaSlug={data.arenaSlug}
          arenaTitle={data.arenaTitle}
          displayElo={data.displayElo}
          solveFormatted={solveFormatted}
          ogCardPath={ogCardPath}
          squareCardPath={squareCardPath}
        />

        <details className="rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)]">
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-[var(--sd-ink)] hover:bg-[var(--sd-surface-sunk)]">
            Inspect Canonical Receipt JSON
          </summary>
          <div className="border-t border-[var(--sd-border)] bg-[var(--sd-surface-sunk)] p-4">
            <pre className="sd-tabular overflow-x-auto text-xs leading-relaxed text-[var(--sd-ink)]">
              {JSON.stringify(jsonPayload, null, 2)}
            </pre>
          </div>
        </details>
      </main>
      <SiteFooter />
    </div>
  );
}
