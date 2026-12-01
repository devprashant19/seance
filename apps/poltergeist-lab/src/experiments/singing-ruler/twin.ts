import type { TwinChannels, TwinPose, TwinSpec, TwinTrack } from "../../lab/twin/types.js";
import { analyzeSingingRuler } from "./analysis.js";

export function reconstructSingingRulerTrack(
  channels: TwinChannels,
  inputs: Record<string, number>,
): TwinTrack {
  const spectrum = channels["audio.spectrum"] ?? [];
  if (spectrum.length === 0) {
    return {
      kind: "singing-ruler",
      sensorLabel: "Reconstructed from your microphone",
      hasMotion: false,
      refusalReason: "Waiting for microphone spectrum…",
      summary: "No ruler vibration detected yet.",
      durationMs: 0,
      frames: [],
    };
  }

  const spectrumFrames = spectrum.map((s) => {
    const half = Math.floor(s.v.length / 2);
    const frequencies = Array.from({ length: half }, (_, i) => i * 4);
    const magnitudes = s.v.slice(0, half);
    return { t: s.t, frequencies, magnitudes };
  });

  const res = analyzeSingingRuler(spectrumFrames, {
    lengthM: inputs.length ?? inputs.overhang ?? 0.2,
    thicknessM: inputs.thickness ?? 0.001,
    densityKgM3: inputs.density ?? 7850,
  });

  if (res.f1 <= 0) {
    return {
      kind: "singing-ruler",
      sensorLabel: "Reconstructed from your microphone",
      hasMotion: false,
      refusalReason: "No clear cantilever peak — pluck the ruler firmly.",
      summary: "No ruler vibration detected yet.",
      durationMs: Math.max(0, spectrum[spectrum.length - 1]!.t - spectrum[0]!.t),
      frames: [],
    };
  }

  const peakHz = res.f1;
  const slowedFactor = Math.max(10, Math.round(peakHz));
  const visualHz = peakHz / slowedFactor;
  const durationMs = Math.max(2000, spectrum[spectrum.length - 1]!.t - spectrum[0]!.t);
  const count = 90;
  const frames: TwinPose[] = Array.from({ length: count }, (_, i) => {
    const tMs = (i / (count - 1)) * durationMs;
    const phase = 2 * Math.PI * visualHz * (tMs / 1000);
    return { tMs, modePhaseRad: phase, amplitude: Math.sin(phase) };
  });

  return {
    kind: "singing-ruler",
    sensorLabel: "Reconstructed from your microphone",
    hasMotion: true,
    slowedFactor,
    summary: `Ruler fundamental at ${peakHz.toFixed(1)} Hz (slowed ×${slowedFactor}).`,
    durationMs,
    frames,
    meta: { peakHz, slowedFactor },
  };
}

export const singingRulerTwin: TwinSpec = {
  id: "singing-ruler",
  kind: "singing-ruler",
  sensorLabel: "Reconstructed from your microphone",
  reconstruct: reconstructSingingRulerTrack,
  model(_result, _inputs, track) {
    const peakHz = Number(track?.meta?.peakHz ?? 30);
    const slowed = Number(track?.slowedFactor ?? 30);
    const visualHz = peakHz / slowed;
    return (tMs: number): TwinPose => {
      if (!track?.hasMotion) return { tMs, amplitude: 0 };
      const phase = 2 * Math.PI * visualHz * (tMs / 1000);
      return { tMs, modePhaseRad: phase, amplitude: Math.sin(phase) };
    };
  },
};
