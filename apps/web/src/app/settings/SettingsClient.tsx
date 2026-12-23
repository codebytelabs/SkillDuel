"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, Pin, ShieldCheck } from "lucide-react";

interface SessionUserClient {
  id: string;
  email: string;
  name: string;
  handle: string;
  role: string;
  planTier: string;
}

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

  // Email/password form
  const [authMode, setAuthMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [authMessage, setAuthMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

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

  const loadAccountData = useCallback(async () => {
    setLoading(true);
    try {
      const demoRes = await fetch("/api/auth/demo", { cache: "no-store" });
      const demoData = (await demoRes.json()) as {
        user: SessionUserClient | null;
        demoEnabled: boolean;
        localDevPasswordHint?: string;
        accounts: DemoAccountOption[];
      };
      setUser(demoData.user);
      setDemoEnabled(demoData.demoEnabled);
      setDemoAccounts(demoData.accounts ?? []);
      setPasswordHint(demoData.localDevPasswordHint ?? null);

      if (!demoData.user) {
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
  }, [loadAccountData]);

  const handleQuickSwitch = async (email: string) => {
    setAuthMessage(null);
    const res = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (res.ok) {
      await loadAccountData();
    } else {
      setAuthMessage({ kind: "error", text: "Could not switch test account." });
    }
  };

  const handleSignOut = async () => {
    setAuthMessage(null);
    await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "sign-out" }),
    });
    await loadAccountData();
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMessage(null);
    const endpoint =
      authMode === "sign-in" ? "/api/auth/sign-in/email" : "/api/auth/sign-up/email";
    const payload =
      authMode === "sign-in"
        ? { email: emailInput, password: passwordInput }
        : { email: emailInput, password: passwordInput, name: nameInput || "SkillDuel Player" };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { message?: string };
      setAuthMessage({
        kind: "error",
        text: errData.message ?? "Authentication failed. Check email and password.",
      });
      return;
    }

    setEmailInput("");
    setPasswordInput("");
    setNameInput("");
    await loadAccountData();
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

  return (
    <div
      data-surface="concrete"
      className="min-h-screen bg-[#FAF8F5] text-[#1A1D24]"
      style={{ fontFamily: "var(--sd-font-body)" }}
    >
      <header className="border-b border-[#E5E2DC] bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-[18px] font-bold tracking-[-0.025em] text-[#1A1D24]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 100 100"
                fill="none"
                width="24"
                height="24"
                aria-hidden="true"
              >
                <path d="M32 16H64L55 27H37L27 37V55L16 64V32L32 16Z" fill="#1A1D24" />
                <path d="M68 84H36L45 73H63L73 63V45L84 36V68L68 84Z" fill="#1A1D24" />
                <path d="M77 15L85 23L23 85L15 77L77 15Z" fill="#FF5A2C" />
              </svg>
              <span>SkillDuel</span>
            </Link>
            <nav aria-label="Primary" className="hidden items-center gap-5 text-sm sm:flex">
              <Link href="/arena" className="font-medium text-[#525866] hover:text-[#1A1D24]">
                Arenas
              </Link>
              <Link href="/scout" className="font-medium text-[#525866] hover:text-[#1A1D24]">
                Hire Talent
              </Link>
              <Link href="/settings" className="font-bold text-[#1A1D24]">
                Settings
              </Link>
            </nav>
          </div>
          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-xl border border-[#DDD8CF] border-b-[2px] border-b-[#CFC9BE] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1A1D24] transition-colors hover:bg-[#FAF8F5]"
            >
              Sign Out
            </button>
          ) : null}
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div className="border-b border-[#E5E2DC] pb-5">
          <h1
            className="text-3xl font-extrabold tracking-[-0.03em] text-[#1A1D24]"
            style={{ fontFamily: "var(--sd-font-display)", lineHeight: 1.05 }}
          >
            Account &amp; Talent Privacy
          </h1>
          <p className="mt-2 max-w-[68ch] text-sm text-[#525866]">
            Opt-in recruiting visibility defaults to off. Even when enabled, SkillDuel Scout displays only your pseudonym until you accept a double-opt-in Scout Intro.
          </p>
        </div>

        {/* Account / Local Auth Switcher */}
        <section
          aria-labelledby="account-heading"
          className="rounded-[20px] border border-[#E5E2DC] bg-white p-6"
        >
          <h2
            id="account-heading"
            className="text-lg font-extrabold tracking-[-0.02em] text-[#1A1D24]"
            style={{ fontFamily: "var(--sd-font-display)" }}
          >
            {user ? `Signed in as ${user.name}` : "Sign In to SkillDuel"}
          </h2>

          {loading ? (
            <p className="mt-3 text-sm text-[#525866]">Checking session...</p>
          ) : user ? (
            <div className="mt-3 flex flex-wrap items-center gap-2.5 text-sm">
              <span className="sd-tabular font-semibold text-[#1A1D24]">{user.email}</span>
              <span className="rounded-full border border-[#DDD6FE] bg-[#F3F0FF] px-3 py-0.5 text-xs font-bold text-[#5B21B6]">
                Role: {formatRoleLabel(user.role)}
              </span>
              <span className="rounded-full border border-[#BFDBFE] bg-[#EEF4FF] px-3 py-0.5 text-xs font-bold text-[#1E40AF]">
                Plan: {formatPlanLabel(user.planTier)}
              </span>
            </div>
          ) : (
            <form onSubmit={handleEmailAuth} className="mt-4 grid max-w-md gap-3">
              <div className="flex gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setAuthMode("sign-in")}
                  className={`rounded-xl px-3.5 py-2 ${
                    authMode === "sign-in"
                      ? "border-b-[2px] border-[#000000] bg-[#1A1D24] text-white"
                      : "border border-[#DDD8CF] bg-[#FAF8F5] text-[#1A1D24]"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode("sign-up")}
                  className={`rounded-xl px-3.5 py-2 ${
                    authMode === "sign-up"
                      ? "border-b-[2px] border-[#000000] bg-[#1A1D24] text-white"
                      : "border border-[#DDD8CF] bg-[#FAF8F5] text-[#1A1D24]"
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authMode === "sign-up" ? (
                <label className="block text-xs font-semibold text-[#525866]">
                  Display Name
                  <input
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-3 text-base text-[#1A1D24]"
                  />
                </label>
              ) : null}

              <label className="block text-xs font-semibold text-[#525866]">
                Email
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-3 text-base text-[#1A1D24]"
                />
              </label>

              <label className="block text-xs font-semibold text-[#525866]">
                Password
                <input
                  type="password"
                  required
                  minLength={8}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-3 text-base text-[#1A1D24]"
                />
              </label>

              {authMessage ? (
                <p
                  role={authMessage.kind === "error" ? "alert" : "status"}
                  className={`text-xs font-semibold ${
                    authMessage.kind === "error" ? "text-[#B91C1C]" : "text-[#065F46]"
                  }`}
                >
                  {authMessage.text}
                </p>
              ) : null}

              <button
                type="submit"
                className="h-10 rounded-xl border-b-[2px] border-[#C23B15] bg-[#FF5A2C] text-sm font-bold text-[#111214] transition-[transform,background-color] duration-150 hover:bg-[#E84D20] active:translate-y-[1px]"
              >
                {authMode === "sign-in" ? "Sign In" : "Create Account"}
              </button>
            </form>
          )}

          {demoEnabled && demoAccounts.length > 0 ? (
            <div className="mt-6 border-t border-[#ECE9E2] pt-4">
              <p className="text-xs font-bold text-[#525866]">
                Local Test Accounts
                {passwordHint ? (
                  <span className="sd-tabular ml-2 font-normal text-[#606776]">
                    (password: {passwordHint})
                  </span>
                ) : null}
              </p>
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
                          : "border border-[#DDD8CF] border-b-[2px] border-b-[#CFC9BE] bg-[#FAF8F5] text-[#1A1D24] hover:bg-[#F1EDE6]"
                      }`}
                    >
                      <div>{acc.label}</div>
                      <div className="sd-tabular font-normal text-[#525866]">
                        {acc.email}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </section>

        {/* Privacy Controls (TALENT_PROFILES) */}
        {user ? (
          <section
            aria-labelledby="privacy-heading"
            className="rounded-[20px] border border-[#E5E2DC] bg-white p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="privacy-heading"
                className="text-lg font-extrabold tracking-[-0.02em] text-[#1A1D24]"
                style={{ fontFamily: "var(--sd-font-display)" }}
              >
                Talent Profile Privacy Controls
              </h2>
              {profile ? (
                <span
                  className={`sd-tabular inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                    profile.proctoredVerified
                      ? "border-[#A7F3D0] bg-[#EBF9F2] text-[#065F46]"
                      : "border-[#E5E2DC] bg-[#FAF8F5] text-[#525866]"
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
              <div className="flex items-start justify-between gap-4 rounded-xl border border-[#DDD6FE] bg-[#F3F0FF] p-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-[#4C1D95]">
                    <ShieldCheck className="h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
                    <span>Open to Verified Scout Intros</span>
                  </div>
                  <p className="mt-1 text-xs text-[#525866]">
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
                <label className="block text-xs font-semibold text-[#525866]">
                  Minimum Compensation Band
                  <input
                    type="text"
                    required
                    value={minCompBand}
                    onChange={(e) => setMinCompBand(e.target.value)}
                    placeholder="$170k-$210k"
                    className="sd-tabular mt-1 h-10 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-3 text-base text-[#1A1D24]"
                  />
                </label>

                <label className="block text-xs font-semibold text-[#525866]">
                  Preferred Roles
                  <input
                    type="text"
                    required
                    value={preferredRoles}
                    onChange={(e) => setPreferredRoles(e.target.value)}
                    placeholder="Staff Backend Engineer, Systems Engineer"
                    className="mt-1 h-10 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-3 text-base text-[#1A1D24]"
                  />
                </label>
              </div>

              {/* Pinned Skill Reels */}
              {replays.length > 0 ? (
                <div>
                  <h3 className="text-xs font-bold text-[#525866]">
                    Pinned 30s Skill Reels
                  </h3>
                  <ul className="mt-2 divide-y divide-[#ECE9E2] overflow-hidden rounded-xl border border-[#E5E2DC] bg-[#FAF8F5]">
                    {replays.map((r) => {
                      const pinned = pinnedMatchIds.includes(r.matchId);
                      return (
                        <li
                          key={r.matchId}
                          className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-bold text-[#1A1D24]">{r.arenaTitle}</span>
                            <span className="sd-tabular text-[#525866]">
                              {r.elo ? `${r.elo} Elo` : "Unrated"} · {(r.solveMs / 1000).toFixed(1)}s · Integrity {r.integrityScore.toFixed(2)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => togglePin(r.matchId)}
                            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-bold ${
                              pinned
                                ? "border border-[#A7F3D0] border-b-[2px] border-b-[#10B981] bg-[#EBF9F2] text-[#065F46]"
                                : "border border-[#DDD8CF] border-b-[2px] border-b-[#CFC9BE] bg-white text-[#1A1D24]"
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
                  className={`text-xs font-semibold ${
                    profileFeedback.kind === "error"
                      ? "text-[#B91C1C]"
                      : "text-[#065F46]"
                  }`}
                >
                  {profileFeedback.text}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={savingProfile}
                className="h-10 rounded-xl border-b-[2px] border-[#C23B15] bg-[#FF5A2C] px-5 text-sm font-bold text-[#111214] transition-[transform,background-color] duration-150 hover:bg-[#E84D20] active:translate-y-[1px] disabled:opacity-50"
              >
                {savingProfile ? "Saving..." : "Save Privacy Preferences"}
              </button>
            </form>
          </section>
        ) : null}

        {/* Scout Intros Section (Incoming for candidates / Sent for recruiters) */}
        {user ? (
          <section
            aria-labelledby="intros-heading"
            className="rounded-[20px] border border-[#E5E2DC] bg-white p-6"
          >
            <h2
              id="intros-heading"
              className="text-lg font-extrabold tracking-[-0.02em] text-[#1A1D24]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              {introPerspective === "recruiter"
                ? "Sent Scout Intros"
                : "Incoming Scout Intros"}
            </h2>

            {intros.length === 0 ? (
              <p className="mt-3 text-sm text-[#525866]">
                {introPerspective === "recruiter"
                  ? "No Scout Intros dispatched yet. Visit SkillDuel Scout to review opted-in Champions."
                  : "No Scout Intros yet. Organizations must share role title and compensation band upfront."}
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {intros.map((intro) => (
                  <li
                    key={intro.id}
                    className="rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#1A1D24]">
                          {intro.offerSummary.role_title}
                        </p>
                        <p className="text-xs text-[#525866]">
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
                            ? "border-[#A7F3D0] bg-[#EBF9F2] text-[#065F46]"
                            : intro.status === "declined"
                              ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                              : "border-[#E5E2DC] bg-white text-[#1A1D24]"
                        }`}
                      >
                        {intro.status}
                      </span>
                    </div>

                    <div className="sd-tabular mt-2 inline-block rounded-lg border border-[#FED7AA] bg-[#FFF1EB] px-2.5 py-1 text-xs font-bold text-[#9A3412]">
                      Comp Band: {intro.offerSummary.comp_band}
                    </div>

                    <p className="mt-2 text-sm text-[#525866]">
                      {intro.offerSummary.message}
                    </p>

                    {introPerspective === "recruiter" && intro.unlockedContact ? (
                      <p className="mt-2 text-xs font-bold text-[#065F46]">
                        Contact unlocked: {intro.unlockedContact.name} ({intro.unlockedContact.email})
                      </p>
                    ) : null}

                    {introPerspective === "candidate" && intro.status === "pending" ? (
                      <div className="mt-3 flex flex-wrap gap-2">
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
                          className="h-9 rounded-xl border border-[#DDD8CF] border-b-[2px] border-b-[#CFC9BE] bg-white px-4 text-xs font-bold text-[#1A1D24] hover:bg-[#F3F0EA] disabled:opacity-50"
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
        ) : null}
      </main>
    </div>
  );
}
