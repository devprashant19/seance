import type { TwinChannels, TwinPose, TwinSpec, TwinTrack } from "../../lab/twin/types.js";
import { resampleUniform, spectrumPeaks } from "../spectrum.js";

export function reconstructBoardModesTrack(
  channels: TwinChannels,
  _inputs: Record<string, number>,
): TwinTrack {
  const raw = channels.accelG ?? channels.accel ?? [];
  if (raw.length < 20) {
    return {
      kind: "board-modes",
      sensorLabel: "Reconstructed from your accelerometer",
      hasMotion: false,
      refusalReason: "No clear ringing detected — tap the plank firmly.",
      summary: "No plank resonance detected yet.",
      durationMs: 0,
      frames: [],
    };
  }

  const trace = resampleUniform(raw, (v) => v[2] ?? 0);
  const nyquist = trace.fs / 2;
  const spec = spectrumPeaks(trace, 2, Math.max(3, nyquist * 0.95));
  const top = spec.peaks[0];

  if (!top || top.magnitude < 6 * spec.noiseFloor || top.magnitude < 0.005) {
    return {
      kind: "board-modes",
      sensorLabel: "Reconstructed from your accelerometer",
      hasMotion: false,
      refusalReason: "No clear ringing detected — tap the plank firmly.",
      summary: "No plank resonance detected yet.",
      durationMs: Math.max(0, raw[raw.length - 1]!.t - raw[0]!.t),
      frames: [],
    };
  }

  const peakHz = top.hz;
  const slowedFactor = Math.max(10, Math.round(peakHz * 2));
  const visualHz = peakHz / slowedFactor;
  const durationMs = Math.max(2000, raw[raw.length - 1]!.t - raw[0]!.t);
  const count = 90;
  const frames: TwinPose[] = Array.from({ length: count }, (_, i) => {
    const tMs = (i / (count - 1)) * durationMs;
    const phase = 2 * Math.PI * visualHz * (tMs / 1000);
    return { tMs, modePhaseRad: phase, amplitude: Math.sin(phase) };
  });

  return {
    kind: "board-modes",
    sensorLabel: "Reconstructed from your accelerometer",
    hasMotion: true,
    slowedFactor,
    summary: `Plank ringing at ${peakHz.toFixed(1)} Hz (slowed ×${slowedFactor}).`,
    durationMs,
    frames,
    meta: { peakHz, slowedFactor },
  };
}

export const boardModesTwin: TwinSpec = {
  id: "board-modes",
  kind: "board-modes",
  sensorLabel: "Reconstructed from your accelerometer",
  reconstruct: reconstructBoardModesTrack,
  model(_result, _inputs, track) {
    const peakHz = Number(track?.meta?.peakHz ?? 15);
    const slowed = Number(track?.slowedFactor ?? 30);
    const visualHz = peakHz / slowed;
    return (tMs: number): TwinPose => {
      if (!track?.hasMotion) return { tMs, amplitude: 0 };
      const phase = 2 * Math.PI * visualHz * (tMs / 1000);
      return { tMs, modePhaseRad: phase, amplitude: Math.sin(phase) };
    };
  },
};
