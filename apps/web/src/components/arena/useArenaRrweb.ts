"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface ArenaTelemetrySnapshot {
  rrwebActive: boolean;
  eventCount: number;
  tabSwitches: number;
  pasteBursts: number;
  keystrokes: number;
  previewIntegrity: number;
}

const MAX_BUFFERED_EVENTS = 400;

export function useArenaRrweb(active: boolean) {
  const eventsRef = useRef<unknown[]>([]);
  const stopRef = useRef<(() => void) | null>(null);
  const [telemetry, setTelemetry] = useState<ArenaTelemetrySnapshot>({
    rrwebActive: false,
    eventCount: 0,
    tabSwitches: 0,
    pasteBursts: 0,
    keystrokes: 0,
    previewIntegrity: 1.0,
  });

  const computeIntegrityPreview = (
    tabSwitches: number,
    pasteBursts: number
  ): number => {
    const penalty = tabSwitches * 0.08 + pasteBursts * 0.14;
    return Math.max(0.1, Number((1 - penalty).toFixed(2)));
  };

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    eventsRef.current = [];

    const handleVisibility = () => {
      if (document.hidden) {
        setTelemetry((prev) => {
          const tabSwitches = prev.tabSwitches + 1;
          return {
            ...prev,
            tabSwitches,
            previewIntegrity: computeIntegrityPreview(tabSwitches, prev.pasteBursts),
          };
        });
      }
    };

    const handlePaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || !target.closest("#skillduel-arena-root")) return;
      const text = event.clipboardData?.getData("text") ?? "";
      if (text.length >= 120) {
        setTelemetry((prev) => {
          const pasteBursts = prev.pasteBursts + 1;
          return {
            ...prev,
            pasteBursts,
            previewIntegrity: computeIntegrityPreview(prev.tabSwitches, pasteBursts),
          };
        });
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || !target.closest("#skillduel-arena-root")) return;
      if (event.key.length === 1) {
        setTelemetry((prev) => ({ ...prev, keystrokes: prev.keystrokes + 1 }));
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    document.addEventListener("paste", handlePaste);
    document.addEventListener("keydown", handleKeyDown);

    // Scope rrweb strictly to #skillduel-arena-root (never whole document body).
    void (async () => {
      const rootEl = document.getElementById("skillduel-arena-root");
      if (!rootEl || cancelled) return;
      try {
        const rrwebMod = await import("rrweb");
        if (cancelled) return;
        const stopFn = rrwebMod.record({
          root: rootEl,
          maskInputOptions: { password: true, email: true },
          checkoutEveryNms: 30_000,
          emit(event: unknown) {
            if (eventsRef.current.length < MAX_BUFFERED_EVENTS) {
              eventsRef.current.push(event);
            }
          },
        } as Parameters<typeof rrwebMod.record>[0]);

        if (typeof stopFn === "function") {
          stopRef.current = stopFn;
          setTelemetry((prev) => ({ ...prev, rrwebActive: true }));
        }
      } catch {
        // rrweb unavailable in constrained runtime; continue with DOM telemetry signals.
      }
    })();

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibility);
      document.removeEventListener("paste", handlePaste);
      document.removeEventListener("keydown", handleKeyDown);
      if (stopRef.current) {
        stopRef.current();
        stopRef.current = null;
      }
    };
  }, [active]);

  const stopAndCollect = useCallback(() => {
    if (stopRef.current) {
      stopRef.current();
      stopRef.current = null;
    }
    const snapshot = eventsRef.current.slice();
    setTelemetry((prev) => ({
      ...prev,
      rrwebActive: false,
      eventCount: snapshot.length,
    }));
    return snapshot;
  }, []);

  return { telemetry, stopAndCollect };
}
