import { detectCrossings } from "seance-core";
import type { TwinChannels, TwinPose, TwinSpec, TwinTrack } from "../../lab/twin/types.js";

export function reconstructGatePeriodTrack(
  channels: TwinChannels,
  inputs: Record<string, number>,
): TwinTrack {
  const gateFrames = channels["camera.gate"] ?? [];
  const L = inputs.length ?? 1.0;

  if (gateFrames.length < 3) {
    return {
      kind: "gate-period",
      sensorLabel: "Reconstructed from your camera.gate",
      hasMotion: false,
      refusalReason: "Waiting for camera.gate crossings…",
      summary: "No gate crossings detected yet.",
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

  const hasMotion = enters.length >= 2;
  const t0 = gateFrames[0]!.t;
  const durationMs = Math.max(0, gateFrames[gateFrames.length - 1]!.t - t0);

  if (!hasMotion) {
    return {
      kind: "gate-period",
      sensorLabel: "Reconstructed from your camera.gate",
      hasMotion: false,
      refusalReason: "No full swing seen crossing the gate.",
      summary: "No gate crossings detected yet.",
      durationMs,
      frames: [],
      events: enters,
    };
  }

  const frames: TwinPose[] = enters.map((t, idx) => ({
    tMs: t - t0,
    gateIndex: idx,
    crossingActive: true,
    angleRad: idx % 2 === 0 ? 0.15 : -0.15,
  }));

  return {
    kind: "gate-period",
    sensorLabel: "Reconstructed from your camera.gate",
    hasMotion: true,
    summary: `${enters.length} beam crossings recorded on L = ${L.toFixed(2)} m.`,
    durationMs,
    frames,
    events: enters,
    meta: { lengthM: L, t0 },
  };
}

export const gatePeriodTwin: TwinSpec = {
  id: "gate-period",
  kind: "gate-period",
  sensorLabel: "Reconstructed from your camera.gate",
  reconstruct: reconstructGatePeriodTrack,
  model(result, inputs, track) {
    const L = inputs.length ?? 1.0;
    const T = result && result.measured > 0 ? result.measured : 2 * Math.PI * Math.sqrt(L / 9.80665);
    const halfPeriodMs = (T * 1000) / 2;
    const t0 = Number(track?.meta?.t0 ?? 0);
    const firstRel = track?.events?.[0] !== undefined ? track.events[0] - t0 : 0;

    return (tMs: number): TwinPose => {
      if (!track?.hasMotion || halfPeriodMs <= 0) return { tMs, crossingActive: false };
      const phase = ((tMs - firstRel) % halfPeriodMs + halfPeriodMs) % halfPeriodMs;
      const crossingActive = phase < 45 || halfPeriodMs - phase < 45;
      return { tMs, crossingActive };
    };
  },
};
