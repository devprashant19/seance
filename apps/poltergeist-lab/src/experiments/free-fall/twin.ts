import { q } from "seance-core";
import type { TwinChannels, TwinPose, TwinSpec, TwinTrack } from "../../lab/twin/types.js";
import { analyzeFreeFall } from "./analysis.js";

const G_STANDARD = 9.80665;

function accelMag(v: readonly number[]): number {
  const x = v[0] ?? 0;
  const y = v[1] ?? 0;
  const z = v[2] ?? 0;
  return Math.sqrt(x * x + y * y + z * z);
}

export function reconstructFreeFallTrack(
  channels: TwinChannels,
  _inputs: Record<string, number>,
): TwinTrack {
  const accel = channels.accelG ?? channels.accel ?? [];
  if (accel.length < 3) {
    return {
      kind: "free-fall",
      sensorLabel: "Reconstructed from your accelerometer",
      hasMotion: false,
      refusalReason: "Waiting for accelerometer drop data…",
      summary: "No accelerometer drop data yet.",
      durationMs: 0,
      frames: [],
    };
  }

  const res = analyzeFreeFall(accel);
  const t0 = accel[0]!.t;
  const durationMs = Math.max(0, accel[accel.length - 1]!.t - t0);
  const hasMotion = res.fallTimeS > 0 && res.h > 0;

  if (!hasMotion) {
    return {
      kind: "free-fall",
      sensorLabel: "Reconstructed from your accelerometer",
      hasMotion: false,
      refusalReason: "No free-fall window detected — drop cleanly onto a soft cushion.",
      summary: "No free-fall window detected yet.",
      durationMs,
      frames: accel.map((s) => ({ tMs: s.t - t0, accelMag: accelMag(s.v), dropProgress: 0, heightM: 0 })),
    };
  }

  const dropStartRel = res.startMs - t0;
  const dropEndRel = res.endMs - t0;
  const fallMs = Math.max(1, dropEndRel - dropStartRel);
  const hM = q(res.h, "m");

  const frames: TwinPose[] = accel.map((s) => {
    const tMs = s.t - t0;
    const mag = accelMag(s.v);
    let dropProgress = 0;
    let heightM: number = hM;
    if (tMs >= dropStartRel && tMs <= dropEndRel) {
      const frac = (tMs - dropStartRel) / fallMs;
      dropProgress = frac * frac; // y = 1/2 g t^2
      heightM = hM * (1 - dropProgress);
    } else if (tMs > dropEndRel) {
      dropProgress = 1;
      heightM = 0;
    }
    const impactFlash = tMs >= dropEndRel && tMs <= dropEndRel + 120;
    return { tMs, accelMag: mag, dropProgress, heightM, impactFlash };
  });

  return {
    kind: "free-fall",
    sensorLabel: "Reconstructed from your accelerometer",
    hasMotion: true,
    summary: `Free fall detected: ${(hM * 100).toFixed(1)} cm drop in ${(res.fallTimeS * 1000).toFixed(0)} ms.`,
    durationMs,
    frames,
    meta: {
      fallHeightM: hM,
      fallTimeS: res.fallTimeS,
      dropStartMs: dropStartRel,
      dropEndMs: dropEndRel,
    },
  };
}

export const freeFallTwin: TwinSpec = {
  id: "free-fall",
  kind: "free-fall",
  sensorLabel: "Reconstructed from your accelerometer",
  reconstruct: reconstructFreeFallTrack,
  model(_result, _inputs, track) {
    const h = Number(track?.meta?.fallHeightM ?? 0.5);
    const dropStartMs = Number(track?.meta?.dropStartMs ?? 0);
    const idealTimeS = Math.sqrt((2 * h) / G_STANDARD);
    const idealMs = Math.max(1, idealTimeS * 1000);

    return (tMs: number): TwinPose => {
      if (!track?.hasMotion) return { tMs, dropProgress: 0, heightM: 0 };
      if (tMs < dropStartMs) return { tMs, dropProgress: 0, heightM: h };
      const dtS = (tMs - dropStartMs) / 1000;
      if (tMs >= dropStartMs + idealMs) return { tMs, dropProgress: 1, heightM: 0 };
      const dropFrac = Math.min(1, (0.5 * G_STANDARD * dtS * dtS) / Math.max(1e-6, h));
      return { tMs, dropProgress: dropFrac, heightM: Math.max(0, h * (1 - dropFrac)) };
    };
  },
};
