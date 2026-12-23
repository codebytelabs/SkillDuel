import type { Metadata } from "next";
import { ShieldAlert, ShieldCheck, ShieldQuestion, ArrowLeft } from "lucide-react";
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
  const title = `${data.arenaTitle} · ${data.displayElo} Elo (${deltaLabel}) | SkillDuel`;
  const description = `Solved in ${formatSplitMs(data.solveMs)} with Integrity ${data.integrityScore.toFixed(2)}. View cryptographic Match Proof Receipt and challenge this score.`;
  const ogImage = `/api/og/rank-card?matchId=${encodeURIComponent(data.matchId)}&format=og`;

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

function LogoMark() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={24}
      height={24}
      fill="none"
      aria-hidden="true"
    >
      <path d="M32 16H64L55 27H37L27 37V55L16 64V32L32 16Z" fill="#111214" />
      <path d="M68 84H36L45 73H63L73 63V45L84 36V68L68 84Z" fill="#111214" />
      <path d="M77 15L85 23L23 85L15 77L77 15Z" fill="#FF4D00" />
    </svg>
  );
}

export default async function VerifyMatchPage({ params }: PageProps) {
  const { matchId } = await params;
  const data = await loadMatchVerificationData(matchId);

  if (!data) {
    return (
      <main
        data-surface="concrete"
        className="min-h-screen bg-[var(--sd-bg)] text-[var(--sd-ink)]"
      >
        <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-12 sm:px-6">
          <header className="flex items-center justify-between border-b border-[var(--sd-border)] pb-4">
            <a href="/" className="inline-flex items-center gap-2.5">
              <LogoMark />
              <span
                className="text-lg font-bold tracking-[-0.025em]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                SkillDuel
              </span>
            </a>
          </header>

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
        </div>
      </main>
    );
  }

  const ogCardPath = `/api/og/rank-card?matchId=${encodeURIComponent(data.matchId)}&format=og`;
  const squareCardPath = `/api/og/rank-card?matchId=${encodeURIComponent(data.matchId)}&format=square`;
  const solveFormatted = formatSplitMs(data.solveMs);
  const deltaFormatted = !data.rated
    ? "Unrated"
    : data.eloDelta > 0
      ? `+${data.eloDelta} ELO`
      : `${data.eloDelta} ELO`;

  const statusMeta =
    data.receiptState === "verified"
      ? {
          label: "Ed25519 Signature Valid",
          detail: `Verified against server public key${data.verification?.keyId ? ` (${data.verification.keyId})` : ""}.`,
          borderClass: "border-[var(--sd-verified)]",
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
            textClass: "text-[var(--sd-danger)]",
            icon: <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />,
          }
        : {
            label: "Receipt Unsigned",
            detail:
              "This match record does not yet carry a signed Ed25519 Match Proof Receipt.",
            borderClass: "border-[var(--sd-border-strong)]",
            textClass: "text-[var(--sd-ink-muted)]",
            icon: <ShieldQuestion className="h-5 w-5 shrink-0" aria-hidden="true" />,
          };

  const jsonPayload = {
    verification: data.verification ?? {
      valid: false,
      status: data.receiptState,
      authoritativeAlgorithm: "Ed25519",
    },
    receipt: data.receipt,
    payload: data.payload,
  };

  return (
    <main
      data-surface="concrete"
      className="min-h-screen bg-[var(--sd-bg)] text-[var(--sd-ink)]"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--sd-border)] pb-4">
          <a href="/" className="inline-flex items-center gap-2.5">
            <LogoMark />
            <span
              className="text-lg font-bold tracking-[-0.025em]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              SkillDuel
            </span>
          </a>

          <nav className="flex items-center gap-4 text-sm text-[var(--sd-ink-muted)]">
            <a href="/" className="hover:text-[var(--sd-ink)]">
              Arenas
            </a>
            <a
              href={`/arena/${data.arenaSlug}`}
              className="font-medium text-[var(--sd-ink)] hover:text-[var(--sd-accent-text)]"
            >
              Enter {data.arenaTitle}
            </a>
          </nav>
        </header>

        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h1
                className="text-3xl font-extrabold leading-tight tracking-[-0.03em] text-[var(--sd-ink)] sm:text-4xl"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                {data.arenaTitle} Verification
              </h1>
              <p className="text-sm text-[var(--sd-ink-muted)]">
                Match ID{" "}
                <span className="sd-tabular font-medium text-[var(--sd-ink)]">
                  {data.matchId}
                </span>
              </p>
            </div>

            <div
              role="status"
              className={`inline-flex items-center gap-2 rounded-[var(--sd-radius-pill)] border bg-[var(--sd-surface)] px-4 py-2 text-sm font-semibold ${statusMeta.borderClass} ${statusMeta.textClass}`}
            >
              {statusMeta.icon}
              <span>{statusMeta.label}</span>
            </div>
          </div>

          <p className="max-w-[68ch] text-sm leading-relaxed text-[var(--sd-ink-muted)]">
            {statusMeta.detail}
          </p>

          {!data.rated ? (
            <div className="rounded-[var(--sd-radius-sm)] border border-[var(--sd-danger)] bg-[var(--sd-surface)] px-4 py-3 text-sm text-[var(--sd-danger)]">
              Integrity score {data.integrityScore.toFixed(2)} (below 0.80 threshold). Match recorded as Unrated; opponent Elo unchanged.
            </div>
          ) : null}

          {data.isGhost ? (
            <div className="rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-3 text-sm text-[var(--sd-ink-muted)]">
              Matched with Verified Ghost ({data.eloBefore} Elo band) from a real recorded human run.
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
          matchId={data.matchId}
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
      </div>
    </main>
  );
}
