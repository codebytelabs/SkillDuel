"use client";

import { useEffect, useRef, useState } from "react";
import { Film, Pause, Play, Terminal, Volume2, VolumeX } from "lucide-react";
import type { ArenaSlug } from "@skillduel/shared/domain";
import { LiveArenaPreview } from "./LiveArenaPreview";

interface BragHeroStageProps {
  activeArena: ArenaSlug;
}

type StageMode = "video" | "preview";

export function BragHeroStage({ activeArena }: BragHeroStageProps) {
  const [stageMode, setStageMode] = useState<StageMode>("video");
  const [videoFailed, setVideoFailed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || stageMode !== "video" || videoFailed) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      video.pause();
      setIsPlaying(false);
      return;
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        setIsPlaying(false);
      });
    }
  }, [stageMode, videoFailed]);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => setIsPlaying(false));
      }
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }

  function toggleMute() {
    const video = videoRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (video) {
      video.muted = nextMuted;
      if (!nextMuted && video.paused) {
        const p = video.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => undefined);
        }
      }
    }
  }

  const showingVideo = stageMode === "video" && !videoFailed;

  return (
    <div className="rounded-[18px] bg-white/[0.04] p-2 shadow-[0_0_0_1px_rgba(255,255,255,0.10),0_32px_72px_-28px_rgba(0,0,0,0.85)]">
      <div className="overflow-hidden rounded-[12px] bg-[#111215] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_0_0_1px_rgba(255,255,255,0.08)]">
        {/* Top Bezel Toggle Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15171D] px-3 py-2">
          <div
            role="tablist"
            aria-label="Broadcast stage mode"
            className="inline-flex items-center gap-1 rounded-[8px] border border-white/[0.08] bg-[#0B0C0F] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={stageMode === "video"}
              onClick={() => setStageMode("video")}
              className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[0.75rem] font-semibold leading-none transition-colors duration-[var(--sd-dur-fast)] ${
                stageMode === "video"
                  ? "bg-white/[0.12] text-[#F3F3EF]"
                  : "text-[#A0A5B1] hover:text-[#F3F3EF]"
              }`}
            >
              <Film className="h-3.5 w-3.5 text-[#FF5E1A]" aria-hidden="true" />
              <span>Director&apos;s Cut (25s)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={stageMode === "preview"}
              onClick={() => setStageMode("preview")}
              className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[0.75rem] font-semibold leading-none transition-colors duration-[var(--sd-dur-fast)] ${
                stageMode === "preview"
                  ? "bg-white/[0.12] text-[#F3F3EF]"
                  : "text-[#A0A5B1] hover:text-[#F3F3EF]"
              }`}
            >
              <Terminal className="h-3.5 w-3.5 text-[#14C58A]" aria-hidden="true" />
              <span>Live Arena Preview</span>
            </button>
          </div>

          <span className="sd-tabular hidden items-center gap-1.5 text-[0.6875rem] font-medium text-[#A0A5B1] sm:inline-flex">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                showingVideo ? "bg-[#FF4D00]" : "bg-[#14C58A]"
              }`}
              aria-hidden="true"
            />
            {showingVideo
              ? "124 BPM // BROADCAST"
              : videoFailed && stageMode === "video"
                ? "LIVE FALLBACK"
                : "INTERACTIVE"}
          </span>
        </div>

        {/* Stage Viewport */}
        <div className="relative min-h-[340px] sm:min-h-[368px]">
          {showingVideo ? (
            <div className="relative aspect-[16/10] w-full bg-[#0B0C0F]">
              <video
                ref={videoRef}
                src="/media/skillduel-brag.mp4"
                poster="/media/skillduel-brag-poster.jpg"
                playsInline
                muted={isMuted}
                autoPlay
                loop
                preload="metadata"
                aria-label="SkillDuel 25-second Director's Cut launch video"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onError={() => setVideoFailed(true)}
                className="block h-full w-full object-cover"
              />

              {/* Subtle bottom scrim for control legibility */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0B0C0F]/90 via-[#0B0C0F]/40 to-transparent"
              />

              {/* Custom Tactile Overlay Controls */}
              <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={togglePlayback}
                  aria-label={
                    isPlaying ? "Pause Director's Cut video" : "Play Director's Cut video"
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/20 bg-[#111215]/85 px-3 text-[0.75rem] font-semibold text-[#F3F3EF] backdrop-blur-sm transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:border-white/40 hover:bg-[#1C1E25] active:scale-[0.98]"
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
                  aria-label={
                    isMuted
                      ? "Turn sound on for Director's Cut video"
                      : "Mute Director's Cut video"
                  }
                  className={
                    isMuted
                      ? "inline-flex h-8 items-center gap-1.5 rounded-full border border-[#FF4D00]/70 bg-[#FF4D00] px-3 text-[0.75rem] font-bold text-[#111214] transition-[background-color,transform] duration-[var(--sd-dur-fast)] hover:bg-[#FF5E1A] active:scale-[0.98]"
                      : "inline-flex h-8 items-center gap-1.5 rounded-full border border-white/20 bg-[#111215]/85 px-3 text-[0.75rem] font-semibold text-[#F3F3EF] backdrop-blur-sm transition-[background-color,border-color,transform] duration-[var(--sd-dur-fast)] hover:border-white/40 hover:bg-[#1C1E25] active:scale-[0.98]"
                  }
                >
                  {isMuted ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sound On</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[#14C58A]" aria-hidden="true" />
                      <span>Sound Off</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[340px] flex-col sm:min-h-[368px]">
              {videoFailed && stageMode === "video" ? (
                <div className="border-b border-white/[0.06] bg-[#16181F] px-4 py-1.5 text-[0.75rem] text-[#A0A5B1]">
                  Director&apos;s Cut MP4 is pending local render. Showing interactive Live Arena Preview.
                </div>
              ) : null}
              <div className="flex-1">
                <LiveArenaPreview activeArena={activeArena} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
