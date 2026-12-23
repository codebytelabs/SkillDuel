"use client";

import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, Loader2, Mail, ShieldCheck } from "lucide-react";
import {
  createSupabaseBrowserClient,
  isSupabaseAuthConfigured,
} from "@/lib/supabase/client";

export interface SessionUserClient {
  id: string;
  email: string;
  name: string;
  handle: string;
  role: string;
  planTier: string;
}

export type AuthTabMode = "sign-in" | "sign-up" | "magic-link";

export interface AuthPanelProps {
  nextPath?: string;
  initialMode?: AuthTabMode;
  onSuccess?: (user?: SessionUserClient | null) => void;
  title?: string;
  subtitle?: string;
}

export function sanitizeNextPath(raw: string | null | undefined, fallback = "/arena"): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed;
}

function dispatchAuthChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("skillduel:auth-changed"));
  }
}

const TABS: { id: AuthTabMode; label: string }[] = [
  { id: "sign-in", label: "Sign In" },
  { id: "sign-up", label: "Create Account" },
  { id: "magic-link", label: "Magic Link" },
];

export function AuthPanel({
  nextPath = "/arena",
  initialMode = "sign-in",
  onSuccess,
  title,
  subtitle,
}: AuthPanelProps) {
  const [mode, setMode] = useState<AuthTabMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const safeNext = sanitizeNextPath(nextPath, "/arena");

  const handleTabChange = (nextMode: AuthTabMode) => {
    setMode(nextMode);
    setStatus(null);
  };

  const syncServerSession = async (): Promise<SessionUserClient | null> => {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "sync" }),
    });
    if (!res.ok) {
      throw new Error("Signed in, but could not sync your session. Please try again.");
    }
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      user?: SessionUserClient | null;
    };
    return data.user ?? null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);

    try {
      const supabaseReady = isSupabaseAuthConfigured();
      const supabase = supabaseReady ? createSupabaseBrowserClient() : null;

      if (supabaseReady && supabase) {
        if (mode === "sign-in") {
          const { error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
          if (error) {
            setStatus({ kind: "error", text: error.message || "Invalid email or password." });
            return;
          }
          const syncedUser = await syncServerSession();
          dispatchAuthChanged();
          setPassword("");
          onSuccess?.(syncedUser);
          return;
        }

        if (mode === "sign-up") {
          const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
          const { data, error } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: { full_name: name.trim() || "SkillDuel Player" },
              emailRedirectTo: redirectTo,
            },
          });
          if (error) {
            setStatus({ kind: "error", text: error.message || "Could not create your account." });
            return;
          }
          if (data.session) {
            const syncedUser = await syncServerSession();
            dispatchAuthChanged();
            setPassword("");
            onSuccess?.(syncedUser);
            return;
          }
          setStatus({
            kind: "ok",
            text: "Account created. Check your inbox to confirm your email and enter SkillDuel.",
          });
          setPassword("");
          return;
        }

        // Magic Link flow
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: {
            emailRedirectTo: redirectTo,
          },
        });
        if (error) {
          setStatus({ kind: "error", text: error.message || "Could not send magic link." });
          return;
        }
        setStatus({
          kind: "ok",
          text: "Magic link sent. Open the link in your inbox to enter SkillDuel.",
        });
        return;
      }

      // Local development / test fallback (Better Auth email endpoints)
      if (mode === "magic-link") {
        setStatus({
          kind: "error",
          text: "Magic link sign-in requires Supabase Auth configuration. Use Sign In with email and password on localhost.",
        });
        return;
      }

      const endpoint =
        mode === "sign-in" ? "/api/auth/sign-in/email" : "/api/auth/sign-up/email";
      const payload =
        mode === "sign-in"
          ? { email: email.trim(), password }
          : {
              email: email.trim(),
              password,
              name: name.trim() || "SkillDuel Player",
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as {
          message?: string;
          error?: string;
        };
        setStatus({
          kind: "error",
          text: errData.message ?? errData.error ?? "Authentication failed. Check email and password.",
        });
        return;
      }

      let resolvedUser: SessionUserClient | null = null;
      try {
        const sessionRes = await fetch("/api/auth/session", { cache: "no-store" });
        if (sessionRes.ok) {
          const sessionJson = (await sessionRes.json()) as { user?: SessionUserClient | null };
          resolvedUser = sessionJson.user ?? null;
        }
      } catch {
        // Non-blocking; caller refreshes session state
      }

      setEmail("");
      setPassword("");
      setName("");
      dispatchAuthChanged();
      onSuccess?.(resolvedUser);
    } catch (err) {
      setStatus({
        kind: "error",
        text: err instanceof Error ? err.message : "Something went wrong. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const headingText =
    title ??
    (mode === "sign-in"
      ? "Welcome back"
      : mode === "sign-up"
        ? "Create your SkillDuel account"
        : "Sign in with a magic link");

  const subText =
    subtitle ??
    (mode === "sign-in"
      ? "Pick up your verified Elo ladders, receipts, and Skill Reels."
      : mode === "sign-up"
        ? "Start free. Keep every rated duel split and signed receipt."
        : "No password required. We send a one-time link straight to your inbox.");

  const submitLabel =
    mode === "sign-in"
      ? "Sign In"
      : mode === "sign-up"
        ? "Create Account"
        : "Send Magic Link";

  const submittingLabel =
    mode === "sign-in"
      ? "Signing in..."
      : mode === "sign-up"
        ? "Creating account..."
        : "Sending link...";

  return (
    <div className="w-full">
      <div className="mb-5">
        <h2
          className="text-[1.5rem] font-extrabold tracking-[-0.025em] text-[var(--sd-ink)]"
          style={{ fontFamily: "var(--sd-font-display)", lineHeight: 1.12 }}
        >
          {headingText}
        </h2>
        <p className="mt-1.5 text-[0.9rem] leading-[1.5] text-[var(--sd-ink-muted)]">
          {subText}
        </p>
      </div>

      {/* Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Authentication method"
        className="mb-6 grid grid-cols-3 gap-1 rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface-sunk)] p-1"
      >
        {TABS.map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleTabChange(tab.id)}
              className={`rounded-xl px-2.5 py-2 text-[0.8125rem] font-bold transition-all duration-[var(--sd-dur-fast)] ${
                active
                  ? "border border-[var(--sd-border)] bg-white text-[var(--sd-ink)] shadow-[0_2px_0_0_var(--sd-border)]"
                  : "border border-transparent text-[var(--sd-ink-muted)] hover:text-[var(--sd-ink)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "sign-up" ? (
          <label className="block text-[0.8125rem] font-bold text-[var(--sd-ink)]">
            Display Name
            <input
              type="text"
              required
              autoComplete="name"
              placeholder="Alex Rivera"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-3.5 text-[0.9375rem] font-medium text-[#1C1917] placeholder:text-[#78716C] transition-[border-color,background-color,box-shadow] duration-[var(--sd-dur-fast)] focus:border-[#FF5A2C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5A2C]/20"
            />
          </label>
        ) : null}

        <label className="block text-[0.8125rem] font-bold text-[var(--sd-ink)]">
          Email Address
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="you@domain.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] px-3.5 text-[0.9375rem] font-medium text-[#1C1917] placeholder:text-[#78716C] transition-[border-color,background-color,box-shadow] duration-[var(--sd-dur-fast)] focus:border-[#FF5A2C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5A2C]/20"
          />
        </label>

        {mode !== "magic-link" ? (
          <div className="block">
            <label
              htmlFor="auth-panel-password"
              className="block text-[0.8125rem] font-bold text-[var(--sd-ink)]"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="auth-panel-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                placeholder={mode === "sign-up" ? "At least 8 characters" : "Enter your password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#DDD8CF] bg-[#FAF8F5] pl-3.5 pr-11 text-[0.9375rem] font-medium text-[#1C1917] placeholder:text-[#78716C] transition-[border-color,background-color,box-shadow] duration-[var(--sd-dur-fast)] focus:border-[#FF5A2C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5A2C]/20"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--sd-ink-muted)] transition-colors hover:bg-[var(--sd-surface-sunk)] hover:text-[var(--sd-ink)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--sd-sky-border)] bg-[var(--sd-sky-bg)] px-3.5 py-3 text-[0.8125rem] text-[var(--sd-sky-ink)]">
            <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              We will email you a single-use sign-in link that opens directly into SkillDuel.
            </span>
          </div>
        )}

        {status ? (
          <div
            role={status.kind === "error" ? "alert" : "status"}
            className={`flex items-start gap-2 rounded-xl border px-3.5 py-3 text-[0.8125rem] font-semibold leading-[1.45] ${
              status.kind === "error"
                ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                : "border-[var(--sd-mint-border)] bg-[var(--sd-mint-bg)] text-[var(--sd-mint-ink)]"
            }`}
          >
            {status.kind === "ok" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : null}
            <span>{status.text}</span>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#C23B15] border-b-[3px] bg-[#FF5A2C] text-[0.9375rem] font-extrabold text-[#1C1917] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FF7047] active:translate-y-[1px] active:border-b-[2px] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{submittingLabel}</span>
            </>
          ) : (
            <span>{submitLabel}</span>
          )}
        </button>
      </form>

      <div className="mt-5 flex items-center justify-center gap-2 border-t border-[var(--sd-border)] pt-4 text-[0.75rem] font-medium text-[var(--sd-ink-muted)]">
        <ShieldCheck className="h-3.5 w-3.5 text-[var(--sd-verified)]" aria-hidden="true" />
        <span>Protected by Supabase Auth. Zero spam.</span>
      </div>
    </div>
  );
}
