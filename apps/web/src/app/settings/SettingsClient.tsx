"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  EyeOff,
  Lock,
  LogOut,
  Pin,
  ShieldCheck,
  WalletCards,
} from "lucide-react";
import { TopNav } from "@/components/chrome/TopNav";
import { AuthPanel, type SessionUserClient } from "@/components/auth/AuthPanel";
import {
  createSupabaseBrowserClient,
  isSupabaseAuthConfigured,
} from "@/lib/supabase/client";

interface DemoAccountOption {
  id: string;
  email: string;
  handle: string;
  name: string;
  role: string;
  label: string;
  summary: string;
}

interface TalentProfileData {
  userId: string;
  openToIntros: boolean;
  minCompBand: string;
  preferredRoles: string;
  proctoredVerified: boolean;
  pseudonym: string;
  pinnedMatchIds: string[];
}

interface ReplayOption {
  matchId: string;
  arenaSlug: string;
  arenaTitle: string;
  solveMs: number;
  integrityScore: number;
  elo: number | null;
  hasReplay: boolean;
  isGhost: boolean;
  pinned: boolean;
}

interface ScoutIntroItem {
  id: string;
  orgName: string;
  pseudonym?: string;
  status: "pending" | "accepted" | "declined" | "withdrawn";
  offerSummary: {
    role_title: string;
    comp_band: string;
    location: string;
    message: string;
  };
  unlockedContact?: { email: string; name: string | null } | null;
  createdAt: string;
}

const PRIVACY_DEFAULTS = [
  {
    title: "Open to Intros defaults to Off",
    description:
      "Creating an account never lists you in SkillDuel Scout. Recruiting visibility is strictly opt-in.",
    icon: ShieldCheck,
    chipClass: "border-[var(--sd-mint-border)] bg-white text-[var(--sd-mint-ink)]",
  },
  {
    title: "Pseudonymous Skill Reels only",
    description:
      "Even after you opt in, hiring teams see only a pseudonym and your verified match replay splits.",
    icon: EyeOff,
    chipClass: "border-[var(--sd-lavender-border)] bg-white text-[var(--sd-lavender-ink)]",
  },
  {
    title: "Upfront comp band required before email unlock",
    description:
      "Your name and email stay locked until you review the role scope and accept a specific Scout Intro.",
    icon: WalletCards,
    chipClass: "border-[var(--sd-butter-border)] bg-white text-[var(--sd-butter-ink)]",
  },
] as const;

function formatRoleLabel(role: string): string {
  switch (role) {
    case "recruiter":
      return "Hiring Team";
    case "admin":
      return "Admin";
    case "user":
    case "player":
      return "Player";
    default:
      return role
        .replace(/_/g, " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
}

function formatPlanLabel(planTier: string): string {
  switch (planTier) {
    case "b2b_starter":
      return "Scout Starter";
    case "b2b_growth":
      return "Scout Growth";
    case "pro":
      return "Pro";
    case "free":
      return "Free";
    default:
      return planTier
        .replace(/^b2b_/i, "scout_")
        .replace(/_/g, " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
}

export function SettingsClient() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<SessionUserClient | null>(null);
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountOption[]>([]);
  const [passwordHint, setPasswordHint] = useState<string | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);

  // Talent profile state
  const [profile, setProfile] = useState<TalentProfileData | null>(null);
  const [replays, setReplays] = useState<ReplayOption[]>([]);
  const [openToIntros, setOpenToIntros] = useState(false);
  const [minCompBand, setMinCompBand] = useState("$150k-$180k");
  const [preferredRoles, setPreferredRoles] = useState("Software Engineer");
  const [pinnedMatchIds, setPinnedMatchIds] = useState<string[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  // Scout Intros state
  const [introPerspective, setIntroPerspective] = useState<"candidate" | "recruiter">("candidate");
  const [intros, setIntros] = useState<ScoutIntroItem[]>([]);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const loadAccountData = useCallback(async () => {
    setLoading(true);
    try {
      const [demoRes, sessionRes] = await Promise.all([
        fetch("/api/auth/demo", { cache: "no-store" }),
        fetch("/api/auth/session", { cache: "no-store" }).catch(() => null),
      ]);

      const demoData = (await demoRes.json()) as {
        user: SessionUserClient | null;
        demoEnabled: boolean;
        localDevPasswordHint?: string;
        accounts: DemoAccountOption[];
      };

      let sessionUser: SessionUserClient | null = null;
      if (sessionRes && sessionRes.ok) {
        const sessionData = (await sessionRes.json()) as {
          user?: SessionUserClient | null;
        };
        sessionUser = sessionData.user ?? null;
      }

      const activeUser = sessionUser ?? demoData.user ?? null;
      setUser(activeUser);
      setDemoEnabled(demoData.demoEnabled);
      setDemoAccounts(demoData.accounts ?? []);
      setPasswordHint(demoData.localDevPasswordHint ?? null);

      if (!activeUser) {
        setProfile(null);
        setReplays([]);
        setIntros([]);
        return;
      }

      const [profileRes, introsRes] = await Promise.all([
        fetch("/api/b2b/profile", { cache: "no-store" }),
        fetch("/api/b2b/intros", { cache: "no-store" }),
      ]);

      if (profileRes.ok) {
        const pd = (await profileRes.json()) as {
          profile: TalentProfileData;
          replays: ReplayOption[];
        };
        setProfile(pd.profile);
        setOpenToIntros(pd.profile.openToIntros);
        setMinCompBand(pd.profile.minCompBand);
        setPreferredRoles(pd.profile.preferredRoles);
        setPinnedMatchIds(pd.profile.pinnedMatchIds ?? []);
        setReplays(pd.replays ?? []);
      }

      if (introsRes.ok) {
        const idata = (await introsRes.json()) as {
          perspective: "candidate" | "recruiter";
          intros: ScoutIntroItem[];
        };
        setIntroPerspective(idata.perspective);
        setIntros(idata.intros ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccountData();
    const onAuthChanged = () => {
      void loadAccountData();
    };
    window.addEventListener("skillduel:auth-changed", onAuthChanged);
    return () => window.removeEventListener("skillduel:auth-changed", onAuthChanged);
  }, [loadAccountData]);

  const handleQuickSwitch = async (email: string) => {
    setSwitchError(null);
    const res = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (res.ok) {
      window.dispatchEvent(new Event("skillduel:auth-changed"));
      await loadAccountData();
    } else {
      setSwitchError("Could not switch test account.");
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    setSwitchError(null);
    try {
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sign-out" }),
      });
      if (isSupabaseAuthConfigured()) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await supabase.auth.signOut().catch(() => {});
        }
      }
      window.dispatchEvent(new Event("skillduel:auth-changed"));
      await loadAccountData();
    } finally {
      setSigningOut(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileFeedback(null);
    try {
      const res = await fetch("/api/b2b/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          openToIntros,
          minCompBand,
          preferredRoles,
          pinnedMatchIds,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        profile?: TalentProfileData;
      };
      if (!res.ok || !data.profile) {
        setProfileFeedback({
          kind: "error",
          text: data.error ?? "Failed to update privacy preferences.",
        });
        return;
      }
      setProfile(data.profile);
      setOpenToIntros(data.profile.openToIntros);
      setProfileFeedback({
        kind: "ok",
        text: data.profile.openToIntros
          ? `Saved. ${data.profile.pseudonym} is visible on SkillDuel Scout (email stays hidden until you accept an intro).`
          : "Saved. Your profile is hidden from SkillDuel Scout.",
      });
    } catch {
      setProfileFeedback({ kind: "error", text: "Network error while saving preferences." });
    } finally {
      setSavingProfile(false);
    }
  };

  const togglePin = (matchId: string) => {
    setPinnedMatchIds((prev) =>
      prev.includes(matchId) ? prev.filter((id) => id !== matchId) : [...prev, matchId].slice(0, 6)
    );
  };

  const handleRespondIntro = async (introId: string, decision: "accept" | "decline") => {
    setRespondingId(introId);
    try {
      const res = await fetch(`/api/b2b/intros/${introId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      if (res.ok) {
        await loadAccountData();
      }
    } finally {
      setRespondingId(null);
    }
  };

  const avatarInitial = (user?.handle?.[0] ?? user?.name?.[0] ?? "S").toUpperCase();

  const renderDemoAccounts = () => {
    if (!demoEnabled || demoAccounts.length === 0) return null;
    return (
      <div className="mt-6 border-t border-[var(--sd-border)] pt-5">
        <p className="text-xs font-bold text-[var(--sd-ink-muted)]">
          Local Test Accounts
          {passwordHint ? (
            <span className="sd-tabular ml-2 font-normal text-[var(--sd-ink-subtle)]">
              (password: {passwordHint})
            </span>
          ) : null}
        </p>
        {switchError ? (
          <p role="alert" className="mt-2 text-xs font-semibold text-[#B91C1C]">
            {switchError}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {demoAccounts.map((acc) => {
            const active = user?.email === acc.email;
            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => handleQuickSwitch(acc.email)}
                className={`rounded-xl px-3 py-2 text-left text-xs font-bold transition-colors ${
                  active
                    ? "border-2 border-[#FF5A2C] bg-[#FFF1EB] text-[#9A3412]"
                    : "border border-[#DDD8CF] border-b-[2px] border-b-[#CFC9BE] bg-[#FAF8F5] text-[#1C1917] hover:bg-[#F1EDE6]"
                }`}
              >
                <div>{acc.label}</div>
                <div className="sd-tabular font-normal text-[var(--sd-ink-muted)]">
                  {acc.email}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      data-surface="concrete"
      className="flex min-h-screen flex-col bg-[var(--sd-bg)] text-[var(--sd-ink)]"
      style={{ fontFamily: "var(--sd-font-body)" }}
    >
      <TopNav variant="light" />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {/* Clean Page Hero Bar */}
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[var(--sd-border)] pb-6 sm:flex-row sm:items-end">
          <div>
            <h1
              className="text-3xl font-extrabold tracking-[-0.03em] text-[var(--sd-ink)] sm:text-4xl"
              style={{ fontFamily: "var(--sd-font-display)", lineHeight: 1.05 }}
            >
              Account &amp; Talent Privacy
            </h1>
            <p className="mt-2 max-w-[66ch] text-[0.9375rem] leading-[1.55] text-[var(--sd-ink-muted)]">
              Opt-in recruiting visibility defaults to off. Even when enabled, SkillDuel Scout displays only your pseudonym until you accept a double-opt-in Scout Intro.
            </p>
          </div>

          <div className="shrink-0">
            {loading ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-border)] bg-white px-3.5 py-1.5 text-xs font-bold text-[var(--sd-ink-muted)]">
                Checking session...
              </span>
            ) : user ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-mint-border)] bg-[var(--sd-mint-bg)] px-3.5 py-1.5 text-xs font-bold text-[var(--sd-mint-ink)]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Signed in · @{user.handle}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-butter-border)] bg-[var(--sd-butter-bg)] px-3.5 py-1.5 text-xs font-bold text-[var(--sd-butter-ink)]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Guest Mode
              </span>
            )}
          </div>
        </div>

        {loading ? (
          <section className="rounded-[24px] border border-[var(--sd-border)] bg-white p-8">
            <p className="text-sm font-medium text-[var(--sd-ink-muted)]">Checking session...</p>
          </section>
        ) : !user ? (
          /* Signed-Out Balanced 12-Column Layout */
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <section
              aria-labelledby="account-heading"
              className="rounded-[28px] border border-[var(--sd-border)] border-b-[4px] bg-white p-6 sm:p-8 lg:col-span-6"
            >
              <h2 id="account-heading" className="sr-only">
                Sign In to SkillDuel
              </h2>
              <AuthPanel
                nextPath="/settings"
                title="Sign In to SkillDuel"
                subtitle="Manage your privacy switches, pinned Skill Reels, and Scout Intros."
                onSuccess={() => void loadAccountData()}
              />
              {renderDemoAccounts()}
            </section>

            <section
              aria-labelledby="privacy-guarantee-heading"
              className="rounded-[28px] border border-[var(--sd-lavender-border)] border-b-[4px] bg-[var(--sd-lavender-bg)] p-6 sm:p-8 lg:col-span-6"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sd-lavender-border)] bg-white px-3 py-1 text-[0.75rem] font-bold text-[var(--sd-lavender-ink)]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Privacy-First Guarantee
              </span>

              <h2
                id="privacy-guarantee-heading"
                className="mt-4 text-[clamp(1.45rem,2.4vw,1.9rem)] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--sd-ink)]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                Your identity stays locked until you say yes.
              </h2>

              <p className="mt-2.5 text-[0.9rem] leading-[1.55] text-[var(--sd-ink-muted)]">
                Every SkillDuel account begins with conservative defaults. You decide if, when, and with whom to share your contact info.
              </p>

              <ul className="mt-6 space-y-3">
                {PRIVACY_DEFAULTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li
                      key={item.title}
                      className="flex items-start gap-3.5 rounded-[18px] border border-[var(--sd-lavender-border)] bg-white/90 p-4"
                    >
                      <span
                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border ${item.chipClass}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <div
                          className="text-[0.9375rem] font-extrabold tracking-[-0.015em] text-[var(--sd-ink)]"
                          style={{ fontFamily: "var(--sd-font-display)" }}
                        >
                          {item.title}
                        </div>
                        <p className="mt-0.5 text-[0.8125rem] leading-[1.45] text-[var(--sd-ink-muted)]">
                          {item.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/arena/bug-hunt"
                  className="group inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[var(--sd-lavender-border)] border-b-[3px] bg-white px-5 text-[0.875rem] font-bold text-[var(--sd-lavender-ink)] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FAF8FF] active:translate-y-[1px] active:border-b-[2px]"
                >
                  <span>Try Bug Hunt as Guest</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-[var(--sd-dur-fast)] group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </section>
          </div>
        ) : (
          /* Signed-In Tactile Summary + 12-Column Grid */
          <div className="space-y-8">
            <section
              aria-labelledby="account-heading"
              className="rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white p-6 sm:p-7"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[var(--sd-lavender-border)] bg-[var(--sd-lavender-bg)] text-xl font-extrabold text-[var(--sd-lavender-ink)]"
                  >
                    {avatarInitial}
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="account-heading"
                      className="truncate text-xl font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                      style={{ fontFamily: "var(--sd-font-display)" }}
                    >
                      Signed in as {user.name}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-bold text-[var(--sd-ink)]">@{user.handle}</span>
                      <span className="text-[var(--sd-ink-subtle)]">·</span>
                      <span className="sd-tabular text-[var(--sd-ink-muted)]">{user.email}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[var(--sd-lavender-border)] bg-[var(--sd-lavender-bg)] px-3 py-1 text-xs font-bold text-[var(--sd-lavender-ink)]">
                    Role: {formatRoleLabel(user.role)}
                  </span>
                  <span className="rounded-full border border-[var(--sd-sky-border)] bg-[var(--sd-sky-bg)] px-3 py-1 text-xs font-bold text-[var(--sd-sky-ink)]">
                    Plan: {formatPlanLabel(user.planTier)}
                  </span>
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={handleSignOut}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DDD8CF] border-b-[2px] border-b-[#CFC9BE] bg-white px-4 text-xs font-bold text-[var(--sd-ink)] transition-colors hover:bg-[var(--sd-surface-sunk)] disabled:opacity-60"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
                  </button>
                </div>
              </div>

              {renderDemoAccounts()}
            </section>

            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              {/* Left (7 Cols): Privacy Controls (TALENT_PROFILES) */}
              <section
                aria-labelledby="privacy-heading"
                className="rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white p-6 sm:p-7 lg:col-span-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2
                    id="privacy-heading"
                    className="text-lg font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    Talent Profile Privacy Controls
                  </h2>
                  {profile ? (
                    <span
                      className={`sd-tabular inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                        profile.proctoredVerified
                          ? "border-[var(--sd-mint-border)] bg-[var(--sd-mint-bg)] text-[var(--sd-mint-ink)]"
                          : "border-[var(--sd-border)] bg-[var(--sd-bg)] text-[var(--sd-ink-muted)]"
                      }`}
                    >
                      {profile.proctoredVerified ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {profile.pseudonym}
                      {profile.proctoredVerified ? " · Proctored Verified" : ""}
                    </span>
                  ) : null}
                </div>

                <form onSubmit={handleSaveProfile} className="mt-5 space-y-5">
                  {/* Explicit Opt-In Switch */}
                  <div className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--sd-lavender-border)] bg-[var(--sd-lavender-bg)] p-4">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-[#4C1D95]">
                        <ShieldCheck className="h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
                        <span>Open to Verified Scout Intros</span>
                      </div>
                      <p className="mt-1 text-xs leading-[1.5] text-[var(--sd-ink-muted)]">
                        Defaults to off. When enabled, verified hiring teams can inspect your pseudonym and 30-second Skill Reels. Your email and name stay hidden until you accept an intro.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={openToIntros}
                      aria-label="Open to Verified Scout Intros"
                      onClick={() => setOpenToIntros((v) => !v)}
                      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                        openToIntros ? "bg-[#10B981]" : "bg-[#C8C3B9]"
                      }`}
                    >
                      <span
                        className="inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform"
                        style={{
                          transform: openToIntros ? "translateX(20px)" : "translateX(0px)",
                        }}
                      />
                    </button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-bold text-[var(--sd-ink)]">
                      Minimum Compensation Band
                      <input
                        type="text"
                        required
                        value={minCompBand}
                        onChange={(e) => setMinCompBand(e.target.value)}
                        placeholder="$170k-$210k"
                        className="sd-tabular mt-1.5 h-11 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-3.5 text-[0.9375rem] text-[#1C1917] transition-[border-color,background-color,box-shadow] focus:border-[#FF5A2C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5A2C]/20"
                      />
                    </label>

                    <label className="block text-xs font-bold text-[var(--sd-ink)]">
                      Preferred Roles
                      <input
                        type="text"
                        required
                        value={preferredRoles}
                        onChange={(e) => setPreferredRoles(e.target.value)}
                        placeholder="Staff Backend Engineer, Systems Engineer"
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-3.5 text-[0.9375rem] text-[#1C1917] transition-[border-color,background-color,box-shadow] focus:border-[#FF5A2C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5A2C]/20"
                      />
                    </label>
                  </div>

                  {/* Pinned Skill Reels */}
                  {replays.length > 0 ? (
                    <div>
                      <h3 className="text-xs font-bold text-[var(--sd-ink-muted)]">
                        Pinned 30s Skill Reels
                      </h3>
                      <ul className="mt-2 divide-y divide-[#ECE9E2] overflow-hidden rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-bg)]">
                        {replays.map((r) => {
                          const pinned = pinnedMatchIds.includes(r.matchId);
                          return (
                            <li
                              key={r.matchId}
                              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                            >
                              <div className="flex flex-wrap items-center gap-3">
                                <span className="font-bold text-[var(--sd-ink)]">{r.arenaTitle}</span>
                                <span className="sd-tabular text-[var(--sd-ink-muted)]">
                                  {r.elo ? `${r.elo} Elo` : "Unrated"} · {(r.solveMs / 1000).toFixed(1)}s · Integrity {r.integrityScore.toFixed(2)}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => togglePin(r.matchId)}
                                className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-bold transition-colors ${
                                  pinned
                                    ? "border border-[var(--sd-mint-border)] border-b-[2px] border-b-[#10B981] bg-[var(--sd-mint-bg)] text-[var(--sd-mint-ink)]"
                                    : "border border-[#DDD8CF] border-b-[2px] border-b-[#CFC9BE] bg-white text-[var(--sd-ink)] hover:bg-[var(--sd-surface-sunk)]"
                                }`}
                              >
                                <Pin className="h-3 w-3" aria-hidden="true" />
                                {pinned ? "Pinned" : "Pin Reel"}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : null}

                  {profileFeedback ? (
                    <p
                      role={profileFeedback.kind === "error" ? "alert" : "status"}
                      className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                        profileFeedback.kind === "error"
                          ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                          : "border-[var(--sd-mint-border)] bg-[var(--sd-mint-bg)] text-[var(--sd-mint-ink)]"
                      }`}
                    >
                      {profileFeedback.text}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="h-11 rounded-xl border border-[#C23B15] border-b-[3px] bg-[#FF5A2C] px-5 text-sm font-extrabold text-[#1C1917] transition-[transform,background-color] duration-150 hover:bg-[#FF7047] active:translate-y-[1px] active:border-b-[2px] disabled:opacity-50"
                  >
                    {savingProfile ? "Saving..." : "Save Privacy Preferences"}
                  </button>
                </form>
              </section>

              {/* Right (5 Cols): Scout Intros */}
              <section
                aria-labelledby="intros-heading"
                className="rounded-[24px] border border-[var(--sd-border)] border-b-[4px] bg-white p-6 sm:p-7 lg:col-span-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="intros-heading"
                    className="text-lg font-extrabold tracking-[-0.02em] text-[var(--sd-ink)]"
                    style={{ fontFamily: "var(--sd-font-display)" }}
                  >
                    {introPerspective === "recruiter"
                      ? "Sent Scout Intros"
                      : "Incoming Scout Intros"}
                  </h2>
                  <span className="sd-tabular rounded-full border border-[var(--sd-border)] bg-[var(--sd-bg)] px-2.5 py-0.5 text-xs font-bold text-[var(--sd-ink-muted)]">
                    {intros.length}
                  </span>
                </div>

                {intros.length === 0 ? (
                  <div className="mt-4 rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-bg)] p-5">
                    <p className="text-sm leading-[1.55] text-[var(--sd-ink-muted)]">
                      {introPerspective === "recruiter"
                        ? "No Scout Intros dispatched yet. Visit SkillDuel Scout to review opted-in Champions."
                        : "No Scout Intros yet. Organizations must share role title and compensation band upfront."}
                    </p>
                    {introPerspective === "recruiter" ? (
                      <Link
                        href="/scout"
                        className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--sd-lavender-border)] border-b-[2px] bg-[var(--sd-lavender-bg)] px-4 text-xs font-bold text-[var(--sd-lavender-ink)]"
                      >
                        <span>Open SkillDuel Scout</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    ) : null}
                  </div>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {intros.map((intro) => (
                      <li
                        key={intro.id}
                        className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-bg)] p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-[var(--sd-ink)]">
                              {intro.offerSummary.role_title}
                            </p>
                            <p className="text-xs text-[var(--sd-ink-muted)]">
                              {introPerspective === "recruiter"
                                ? `To ${intro.pseudonym ?? "Candidate"}`
                                : `From ${intro.orgName}`}
                              {" · "}
                              {intro.offerSummary.location}
                            </p>
                          </div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize ${
                              intro.status === "accepted"
                                ? "border-[var(--sd-mint-border)] bg-[var(--sd-mint-bg)] text-[var(--sd-mint-ink)]"
                                : intro.status === "declined"
                                  ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                                  : "border-[var(--sd-border)] bg-white text-[var(--sd-ink)]"
                            }`}
                          >
                            {intro.status}
                          </span>
                        </div>

                        <div className="sd-tabular mt-2.5 inline-block rounded-lg border border-[var(--sd-peach-border)] bg-[var(--sd-peach-bg)] px-2.5 py-1 text-xs font-bold text-[var(--sd-peach-ink)]">
                          Comp Band: {intro.offerSummary.comp_band}
                        </div>

                        <p className="mt-2.5 text-sm leading-[1.5] text-[var(--sd-ink-muted)]">
                          {intro.offerSummary.message}
                        </p>

                        {introPerspective === "recruiter" && intro.unlockedContact ? (
                          <p className="mt-2.5 text-xs font-bold text-[var(--sd-mint-ink)]">
                            Contact unlocked: {intro.unlockedContact.name} ({intro.unlockedContact.email})
                          </p>
                        ) : null}

                        {introPerspective === "candidate" && intro.status === "pending" ? (
                          <div className="mt-3.5 flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={respondingId === intro.id}
                              onClick={() => handleRespondIntro(intro.id, "accept")}
                              className="h-9 rounded-xl border-b-[2px] border-[#059669] bg-[#10B981] px-4 text-xs font-bold text-[#06130E] transition-[transform,background-color] duration-150 hover:bg-[#059669] hover:text-white active:translate-y-[1px] disabled:opacity-50"
                            >
                              Accept Intro (Share Email)
                            </button>
                            <button
                              type="button"
                              disabled={respondingId === intro.id}
                              onClick={() => handleRespondIntro(intro.id, "decline")}
                              className="h-9 rounded-xl border border-[#DDD8CF] border-b-[2px] border-b-[#CFC9BE] bg-white px-4 text-xs font-bold text-[var(--sd-ink)] hover:bg-[var(--sd-surface-sunk)] disabled:opacity-50"
                            >
                              Decline
                            </button>
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}
      </main>

      <footer
        data-surface="concrete"
        className="border-t border-[var(--sd-border)] bg-[var(--sd-bg)] text-[var(--sd-ink-muted)]"
      >
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-4 px-4 py-8 text-[0.8125rem] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span
              className="font-extrabold text-[var(--sd-ink)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              SkillDuel
            </span>
            <span className="sd-tabular">skillduel.xyz</span>
            <span>Subscription-only competition. Zero player cash wagers.</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-semibold">
            <Link href="/arena" className="transition-colors hover:text-[var(--sd-ink)]">
              Arenas
            </Link>
            <Link href="/scout" className="transition-colors hover:text-[var(--sd-ink)]">
              Hire Talent
            </Link>
            <Link href="/settings" className="transition-colors hover:text-[var(--sd-ink)]">
              Settings
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
