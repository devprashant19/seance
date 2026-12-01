import type { TwinChannels, TwinPose, TwinSpec, TwinTrack } from "../../lab/twin/types.js";

const MIN_SIGNAL = 15;

export function reconstructGateSpeedTrack(
  channels: TwinChannels,
  inputs: Record<string, number>,
): TwinTrack {
  const gateFrames = channels["camera.gate"] ?? [];
  const distM = inputs.distance ?? 0.2;

  if (gateFrames.length < 2) {
    return {
      kind: "gate-speed",
      sensorLabel: "Reconstructed from your camera.gate",
      hasMotion: false,
      refusalReason: "Waiting for two-gate passage…",
      summary: "No two-gate crossing detected yet.",
      durationMs: 0,
      frames: [],
      events: [],
    };
  }

  let max1 = 0, t1 = gateFrames[0]!.t;
  let max2 = 0, t2 = gateFrames[0]!.t;
  for (const f of gateFrames) {
    const v1 = f.v[0] ?? 0;
    const v2 = f.v[1] ?? 0;
    if (v1 > max1) { max1 = v1; t1 = f.t; }
    if (v2 > max2) { max2 = v2; t2 = f.t; }
  }

  const dtMs = Math.abs(t2 - t1);
  const t0 = gateFrames[0]!.t;
  const durationMs = Math.max(0, gateFrames[gateFrames.length - 1]!.t - t0);

  if (max1 < MIN_SIGNAL || max2 < MIN_SIGNAL || dtMs <= 10) {
    return {
      kind: "gate-speed",
      sensorLabel: "Reconstructed from your camera.gate",
      hasMotion: false,
      refusalReason: "Object wasn't seen crossing both gates at distinct times.",
      summary: "No two-gate crossing detected yet.",
      durationMs,
      frames: [],
      events: [],
    };
  }

  const events = t1 <= t2 ? [t1, t2] : [t2, t1];
  const speedMs = distM / (dtMs / 1000);
  const frames: TwinPose[] = events.map((t, idx) => ({
    tMs: t - t0,
    gateIndex: idx,
    crossingActive: true,
    dropProgress: idx, // 0 = gate 1, 1 = gate 2
  }));

  return {
    kind: "gate-speed",
    sensorLabel: "Reconstructed from your camera.gate",
    hasMotion: true,
    summary: `Crossed Gate 1 → Gate 2 (${(distM * 100).toFixed(0)} cm) in ${dtMs.toFixed(0)} ms (${speedMs.toFixed(2)} m/s).`,
    durationMs,
    frames,
    events,
    meta: { distM, dtMs, t0 },
  };
}

export const gateSpeedTwin: TwinSpec = {
  id: "gate-speed",
  kind: "gate-speed",
  sensorLabel: "Reconstructed from your camera.gate",
  reconstruct: reconstructGateSpeedTrack,
  model(result, inputs, track) {
    const distM = inputs.distance ?? 0.2;
    const t0 = Number(track?.meta?.t0 ?? 0);
    const t1Rel = track?.events?.[0] !== undefined ? track.events[0] - t0 : 0;
    const speed = result && result.measured > 0 ? result.measured : distM / Math.max(0.01, Number(track?.meta?.dtMs ?? 200) / 1000);
    const idealDtMs = (distM / speed) * 1000;

    return (tMs: number): TwinPose => {
      if (!track?.hasMotion) return { tMs, dropProgress: 0 };
      const frac = Math.max(0, Math.min(1, (tMs - t1Rel) / Math.max(1, idealDtMs)));
      return { tMs, dropProgress: frac, crossingActive: frac === 0 || frac === 1 };
    };
  },
};
