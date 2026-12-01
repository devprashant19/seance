import { detectCrossings } from "seance-core";
import type { TwinChannels, TwinPose, TwinSpec, TwinTrack } from "../../lab/twin/types.js";

export function reconstructGateRpmTrack(
  channels: TwinChannels,
  inputs: Record<string, number>,
): TwinTrack {
  const gateFrames = channels["camera.gate"] ?? [];
  const spokes = Math.max(1, inputs.spokes ?? 4);

  if (gateFrames.length < 3) {
    return {
      kind: "gate-rpm",
      sensorLabel: "Reconstructed from your camera.gate",
      hasMotion: false,
      refusalReason: "Waiting for spoked-disk gate events…",
      summary: "No spoke crossings detected yet.",
      durationMs: 0,
      frames: [],
      events: [],
    };
  }

  const samples = gateFrames.map((f) => ({ t: f.t, v: f.v[0] ?? 0 }));
  const maxVal = samples.reduce((m, s) => Math.max(m, s.v), 0);
  const sigma = Math.max(1, maxVal * 0.15);
  const crossings = detectCrossings(samples, 0, sigma, 2.5);
  const enters = crossings.filter((c) => c.direction === "enter").map((c) => c.t);

  const t0 = gateFrames[0]!.t;
  const durationMs = Math.max(0, gateFrames[gateFrames.length - 1]!.t - t0);

  if (enters.length < 2) {
    return {
      kind: "gate-rpm",
      sensorLabel: "Reconstructed from your camera.gate",
      hasMotion: false,
      refusalReason: "Not enough spoke crossings detected.",
      summary: "No spoke crossings detected yet.",
      durationMs,
      frames: [],
      events: enters,
    };
  }

  const stepAngle = (2 * Math.PI) / spokes;
  const frames: TwinPose[] = enters.map((t, idx) => ({
    tMs: t - t0,
    angleRad: idx * stepAngle,
    gateIndex: idx,
    crossingActive: true,
  }));

  return {
    kind: "gate-rpm",
    sensorLabel: "Reconstructed from your camera.gate",
    hasMotion: true,
    summary: `${enters.length} spoke passages across ${spokes}-spoke disk.`,
    durationMs,
    frames,
    events: enters,
    meta: { spokes, t0 },
  };
}

export const gateRpmTwin: TwinSpec = {
  id: "gate-rpm",
  kind: "gate-rpm",
  sensorLabel: "Reconstructed from your camera.gate",
  reconstruct: reconstructGateRpmTrack,
  model(result, inputs, track) {
    const spokes = Math.max(1, inputs.spokes ?? 4);
    const rpm = result && result.measured > 0 ? result.measured : 120;
    const revPerS = rpm / 60;
    return (tMs: number): TwinPose => {
      if (!track?.hasMotion) return { tMs, angleRad: 0 };
      return {
        tMs,
        angleRad: 2 * Math.PI * revPerS * (tMs / 1000),
        crossingActive: ((tMs * revPerS * spokes) / 1000) % 1 < 0.15,
      };
    };
  },
};
