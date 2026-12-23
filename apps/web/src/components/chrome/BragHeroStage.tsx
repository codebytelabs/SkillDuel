"use client";

import { useEffect, useRef, useState } from "react";
import { Film, Pause, Play, Terminal, Volume2, VolumeX } from "lucide-react";
import type { ArenaSlug } from "@skillduel/shared/domain";
import { LiveArenaPreview } from "./LiveArenaPreview";

export type StageMode = "video" | "preview";

interface BragHeroStageProps {
  activeArena: ArenaSlug;
  stageMode: StageMode;
  onStageModeChange: (mode: StageMode) => void;
}

const ARENA_META: Record<
  ArenaSlug,
  { badge: string; frameClass: string; tabDotClass: string }
> = {
  "bug-hunt": {
    badge: "Bug Hunt (180s)",
    frameClass:
      "border-[var(--sd-mint-border)] bg-[var(--sd-mint-bg)]",
    tabDotClass: "bg-[#10B981]",
  },
  "sql-speedrun": {
    badge: "SQL Speedrun (180s)",
    frameClass:
      "border-[var(--sd-sky-border)] bg-[var(--sd-sky-bg)]",
    tabDotClass: "bg-[#2563EB]",
  },
  "ai-vs-real": {
    badge: "AI vs Real (120s)",
    frameClass:
      "border-[var(--sd-peach-border)] bg-[var(--sd-peach-bg)]",
    tabDotClass: "bg-[#FF5A2C]",
  },
};

export function BragHeroStage({
  activeArena,
  stageMode,
  onStageModeChange,
}: BragHeroStageProps) {
  const [videoFailed, setVideoFailed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const soundOnRef = useRef(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || stageMode !== "video" || videoFailed) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      video.pause();
      video.muted = !soundOnRef.current;
      setIsPlaying(false);
      return;
    }

    let cancelled = false;

    async function attemptPlayWithSound() {
      if (!video) return;
      // Always try unmuted autoplay first so sound is ON by default where permitted.
      video.muted = !soundOnRef.current;
      try {
        await video.play();
        if (!cancelled) {
          setIsPlaying(true);
          setSoundBlocked(false);
        }
      } catch {
        // Browser blocked unmuted autoplay before first gesture: fall back to muted autoplay
        // and display the floating "Tap for Sound" pill.
        if (!video) return;
        video.muted = true;
        if (!cancelled) {
          setSoundBlocked(true);
        }
        try {
          await video.play();
          if (!cancelled) {
            setIsPlaying(true);
          }
        } catch {
          if (!cancelled) {
            setIsPlaying(false);
          }
        }
      }
    }

    void attemptPlayWithSound();

    return () => {
      cancelled = true;
    };
  }, [stageMode, videoFailed]);

  function unlockSoundAndPlay() {
    const video = videoRef.current;
    soundOnRef.current = true;
    setSoundOn(true);
    setSoundBlocked(false);
    if (!video) return;
    video.muted = false;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      setIsPlaying(true);
    }
  }

  function handleSurfaceTap() {
    const video = videoRef.current;
    if (!video) return;
    if (soundBlocked || video.muted) {
      unlockSoundAndPlay();
      return;
    }
    togglePlayback();
  }

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      if (soundOn) {
        video.muted = false;
        setSoundBlocked(false);
      }
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      } else {
        setIsPlaying(true);
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }

  function toggleMute() {
    const video = videoRef.current;
    if (soundBlocked || !soundOn) {
      unlockSoundAndPlay();
      return;
    }
    soundOnRef.current = false;
    setSoundOn(false);
    setSoundBlocked(false);
    if (video) {
      video.muted = true;
    }
  }

  const showingVideo = stageMode === "video" && !videoFailed;
  const arenaMeta = ARENA_META[activeArena];
  const isAudible = soundOn && !soundBlocked;

  return (
    <div
      className={`rounded-[28px] border border-b-[4px] p-2.5 shadow-[0_24px_48px_-28px_rgba(28,25,23,0.20)] transition-[background-color,border-color] duration-[var(--sd-dur-base)] ${
        showingVideo
          ? "border-[var(--sd-border)] bg-[var(--sd-surface)]"
          : arenaMeta.frameClass
      }`}
    >
      {/* Top Bezel Toggle Bar */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1.5 pt-0.5">
        <div
          role="tablist"
          aria-label="Hero stage mode"
          className="inline-flex items-center gap-1 rounded-full border border-[var(--sd-border)] bg-[var(--sd-surface-sunk)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={stageMode === "video"}
            onClick={() => onStageModeChange("video")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.8125rem] font-bold leading-none transition-[background-color,color,box-shadow] duration-[var(--sd-dur-fast)] ${
              stageMode === "video"
                ? "bg-[var(--sd-surface)] text-[var(--sd-ink)] shadow-[0_1px_2px_rgba(28,25,23,0.12)]"
                : "text-[var(--sd-ink-muted)] hover:text-[var(--sd-ink)]"
            }`}
          >
            <Film className="h-3.5 w-3.5 text-[var(--sd-accent-text)]" aria-hidden="true" />
            <span>Watch Demo (25s)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={stageMode === "preview"}
            onClick={() => onStageModeChange("preview")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.8125rem] font-bold leading-none transition-[background-color,color,box-shadow] duration-[var(--sd-dur-fast)] ${
              stageMode === "preview"
                ? "bg-[var(--sd-surface)] text-[var(--sd-ink)] shadow-[0_1px_2px_rgba(28,25,23,0.12)]"
                : "text-[var(--sd-ink-muted)] hover:text-[var(--sd-ink)]"
            }`}
          >
            <Terminal className="h-3.5 w-3.5 text-[var(--sd-verified)]" aria-hidden="true" />
            <span>Interactive Preview</span>
          </button>
        </div>

        <span className="sd-tabular hidden items-center gap-1.5 rounded-full border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-1 text-[0.75rem] font-semibold text-[var(--sd-ink-muted)] sm:inline-flex">
          <span
            className={`h-2 w-2 rounded-full ${
              showingVideo ? "bg-[var(--sd-accent)]" : arenaMeta.tabDotClass
            }`}
            aria-hidden="true"
          />
          {showingVideo ? "25s Product Tour" : arenaMeta.badge}
        </span>
      </div>

      {/* Stage Viewport */}
      <div className="relative min-h-[348px] sm:min-h-[372px]">
        {showingVideo ? (
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] border border-[var(--sd-ide-border)] bg-[var(--sd-ide-bg)]">
            <video
              ref={videoRef}
              src="/media/skillduel-brag.mp4"
              poster="/media/skillduel-brag-poster.jpg"
              playsInline
              muted={!isAudible}
              autoPlay
              loop
              preload="metadata"
              aria-label="SkillDuel 25-second product demo video"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onError={() => setVideoFailed(true)}
              className="block h-full w-full object-cover"
            />

            {/* Accessible full-surface tap target to unlock sound / toggle playback */}
            <button
              type="button"
              onClick={handleSurfaceTap}
              aria-label={
                soundBlocked || !soundOn
                  ? "Tap video to play with sound"
                  : isPlaying
                    ? "Pause demo video"
                    : "Play demo video"
              }
              className="absolute inset-0 cursor-pointer bg-transparent focus-visible:outline-offset-[-4px]"
            />

            {/* Subtle bottom scrim for button contrast */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#16181D]/90 via-[#16181D]/35 to-transparent"
            />

            {/* Floating Juicy "Tap for Sound" Pill when browser blocks unmuted autoplay */}
            {soundBlocked ? (
              <div className="pointer-events-none absolute inset-x-0 bottom-14 flex justify-center px-3 sm:bottom-4">
                <button
                  type="button"
                  onClick={unlockSoundAndPlay}
                  aria-label="Tap to turn sound on for the demo video"
                  className="pointer-events-auto inline-flex h-10 items-center gap-2 rounded-full border border-[#D94116] border-b-[3px] bg-[#FF5A2C] px-4 text-[0.8125rem] font-extrabold text-[#1C1917] shadow-[0_8px_20px_-6px_rgba(0,0,0,0.5)] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FF734A] active:translate-y-[1px] active:border-b-[2px]"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>Tap for Sound</span>
                </button>
              </div>
            ) : null}

            {/* Custom Tactile Playback Controls */}
            <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={togglePlayback}
                aria-label={isPlaying ? "Pause demo video" : "Play demo video"}
                className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-white/20 border-b-[2px] bg-[#16181D]/85 px-3.5 text-[0.75rem] font-bold text-[#F3F4F6] backdrop-blur-sm transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:border-white/40 hover:bg-[#1E2128] active:translate-y-[1px]"
              >
                {isPlaying ? (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                )}
                <span>{isPlaying ? "Pause" : "Play"}</span>
              </button>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isAudible ? "Mute demo video" : "Unmute demo video"}
                className={
                  isAudible
                    ? "pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-white/20 border-b-[2px] bg-[#16181D]/85 px-3.5 text-[0.75rem] font-bold text-[#F3F4F6] backdrop-blur-sm transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:border-white/40 hover:bg-[#1E2128] active:translate-y-[1px]"
                    : "pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-[#D94116] border-b-[2px] bg-[#FF5A2C] px-3.5 text-[0.75rem] font-bold text-[#1C1917] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FF734A] active:translate-y-[1px]"
                }
              >
                {isAudible ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                    <span>Sound On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Muted</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex min-h-[348px] flex-col sm:min-h-[372px]">
            {videoFailed && stageMode === "video" ? (
              <div className="mb-2 rounded-[12px] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3.5 py-2 text-[0.75rem] font-medium text-[var(--sd-ink-muted)]">
                Demo video unavailable locally. Showing Interactive Preview instead.
              </div>
            ) : null}
            <div className="flex-1">
              <LiveArenaPreview activeArena={activeArena} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
