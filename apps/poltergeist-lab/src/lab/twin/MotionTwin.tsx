import { useEffect, useMemo, useState } from "react";
import type { TwinChannels, TwinPose } from "./types.js";
import { getTwinSpec } from "./registry.js";
import { PendulumView } from "./views/PendulumView.js";
import { FreeFallView } from "./views/FreeFallView.js";
import { SpinView } from "./views/SpinView.js";
import { GateView } from "./views/GateView.js";
import { ModeShapeView } from "./views/ModeShapeView.js";
import { CoupledView } from "./views/CoupledView.js";

export interface MotionTwinProps {
  readonly experimentId: string;
  readonly channels: TwinChannels;
  readonly inputs: Record<string, number>;
  readonly result?: { readonly measured: number; readonly uncertainty?: number } | null;
  readonly playing?: boolean;
  readonly progress?: number;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

export function MotionTwin({
  experimentId,
  channels,
  inputs,
  result = null,
  playing = true,
  progress,
}: MotionTwinProps) {
  const spec = getTwinSpec(experimentId);
  const reducedMotion = usePrefersReducedMotion();
  const [showModel, setShowModel] = useState(true);
  const [loopFrac, setLoopFrac] = useState(0);

  const track = useMemo(() => {
    if (!spec) return null;
    return spec.reconstruct(channels, inputs);
  }, [spec, channels, inputs]);

  const modelFn = useMemo(() => {
    if (!spec || !track) return null;
    return spec.model(result, inputs, track);
  }, [spec, result, inputs, track]);

  useEffect(() => {
    if (reducedMotion || !playing || progress !== undefined || !track?.hasMotion || track.frames.length < 2) {
      return;
    }
    let raf = 0;
    let start: number | null = null;
    const cycleMs = Math.max(1800, Math.min(8000, track.durationMs || 3500));
    const tick = (ts: number) => {
      if (start === null) start = ts;
      setLoopFrac(((ts - start) % cycleMs) / cycleMs);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion, playing, progress, track]);

  if (!spec || !track) {
    return null;
  }

  const effectiveFrac = reducedMotion
    ? 0.5
    : progress !== undefined
      ? Math.max(0, Math.min(1, progress))
      : loopFrac;

  const frames = track.frames;
  const currentIndex =
    frames.length > 0 ? Math.min(frames.length - 1, Math.floor(effectiveFrac * frames.length)) : 0;
  const currentPose: TwinPose = frames[currentIndex] ?? { tMs: 0 };
  const modelPose = showModel && modelFn ? modelFn(currentPose.tMs) : null;

  return (
    <div
      className="sx-box"
      data-testid="motion-twin"
      style={{
        padding: 12,
        borderRadius: 10,
        background: "#0a0414",
        border: "1px solid rgba(0, 255, 255, 0.28)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
          marginBottom: 8,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "#00ffff",
              textTransform: "uppercase",
              letterSpacing: "0.04em",
            }}
          >
            Motion Twin
          </span>
          <span
            style={{
              fontSize: 10,
              padding: "2px 6px",
              borderRadius: 4,
              background: "rgba(0, 255, 255, 0.1)",
              border: "1px solid rgba(0, 255, 255, 0.25)",
              color: "#bffcff",
            }}
          >
            {track.sensorLabel}
          </span>
          {track.slowedFactor && track.slowedFactor > 1 && (
            <span
              style={{
                fontSize: 10,
                padding: "2px 6px",
                borderRadius: 4,
                background: "rgba(255, 0, 255, 0.14)",
                border: "1px solid rgba(255, 0, 255, 0.35)",
                color: "#ffb3ff",
              }}
            >
              slowed ×{track.slowedFactor}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowModel((m) => !m)}
          aria-pressed={showModel}
          style={{
            padding: "3px 8px",
            fontSize: 11,
            borderRadius: 4,
            cursor: "pointer",
            background: showModel ? "rgba(255, 224, 102, 0.14)" : "transparent",
            border: "1px solid rgba(255, 224, 102, 0.45)",
            color: "#ffe066",
          }}
        >
          {showModel ? "Model: ON" : "Model: OFF"}
        </button>
      </div>

      {!track.hasMotion ? (
        <div
          style={{
            padding: "24px 12px",
            textAlign: "center",
            background: "#07020e",
            borderRadius: 8,
            border: "1px dashed rgba(255, 255, 255, 0.16)",
            color: "#b4a9d6",
            fontSize: 13,
          }}
        >
          {track.refusalReason ?? "No motion detected."}
        </div>
      ) : reducedMotion ? (
        <div
          data-testid="motion-twin-reduced"
          style={{
            padding: 12,
            background: "#07020e",
            borderRadius: 8,
            border: "1px solid rgba(0, 255, 255, 0.18)",
          }}
        >
          <p style={{ fontSize: 12, color: "#00ffff", marginBottom: 6 }}>
            Static trajectory (reduced motion enabled)
          </p>
          <p style={{ fontSize: 12, color: "#e6e0ff", margin: 0 }}>{track.summary}</p>
        </div>
      ) : (
        <div style={{ background: "#07020e", borderRadius: 8, overflow: "hidden" }}>
          {track.kind === "pendulum" && (
            <PendulumView
              track={track}
              currentPose={currentPose}
              modelPose={modelPose}
              showModel={showModel}
              currentIndex={currentIndex}
            />
          )}
          {track.kind === "free-fall" && (
            <FreeFallView
              track={track}
              currentPose={currentPose}
              modelPose={modelPose}
              showModel={showModel}
              currentIndex={currentIndex}
            />
          )}
          {track.kind === "spin" && (
            <SpinView
              track={track}
              currentPose={currentPose}
              modelPose={modelPose}
              showModel={showModel}
            />
          )}
          {(track.kind === "gate-period" || track.kind === "gate-rpm" || track.kind === "gate-speed") && (
            <GateView
              track={track}
              currentPose={currentPose}
              modelPose={modelPose}
              showModel={showModel}
            />
          )}
          {(track.kind === "board-modes" || track.kind === "singing-ruler") && (
            <ModeShapeView
              track={track}
              currentPose={currentPose}
              showModel={showModel}
            />
          )}
          {track.kind === "coupled-pendulums" && (
            <CoupledView
              track={track}
              currentPose={currentPose}
              modelPose={modelPose}
              showModel={showModel}
            />
          )}
        </div>
      )}

      <p
        aria-live="polite"
        style={{
          marginTop: 8,
          marginBottom: 0,
          fontSize: 12,
          color: "#b4a9d6",
        }}
      >
        {track.summary}
      </p>
    </div>
  );
}
