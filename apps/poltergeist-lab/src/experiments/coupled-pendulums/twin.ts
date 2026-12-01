import type { TwinChannels, TwinPose, TwinSpec, TwinTrack } from "../../lab/twin/types.js";
import { dominantAxis } from "../pendulum-g/analysis.js";

export function reconstructCoupledTrack(
  channels: TwinChannels,
  _inputs: Record<string, number>,
): TwinTrack {
  const gyro = channels.gyro ?? [];
  if (gyro.length < 20) {
    return {
      kind: "coupled-pendulums",
      sensorLabel: "Reconstructed from your gyroscope",
      hasMotion: false,
      refusalReason: "Waiting for coupled pendulum swing data…",
      summary: "No coupled oscillation detected yet.",
      durationMs: 0,
      frames: [],
    };
  }

  const axis = dominantAxis(gyro);
  const omegas = gyro.map((s) => s.v[axis] ?? 0);
  const meanW = omegas.reduce((a, b) => a + b, 0) / omegas.length;
  const centeredW = omegas.map((w) => w - meanW);

  const theta: number[] = [0];
  for (let i = 1; i < gyro.length; i++) {
    const dtS = Math.max(0, (gyro[i]!.t - gyro[i - 1]!.t) / 1000);
    theta.push(theta[i - 1]! + 0.5 * (centeredW[i - 1]! + centeredW[i]!) * dtS);
  }
  const meanTh = theta.reduce((a, b) => a + b, 0) / theta.length;
  const centeredTh = theta.map((v) => v - meanTh);

  let aMax = 0;
  for (const v of centeredTh) aMax = Math.max(aMax, Math.abs(v));
  const hasMotion = aMax > 0.015;

  if (!hasMotion) {
    return {
      kind: "coupled-pendulums",
      sensorLabel: "Reconstructed from your gyroscope",
      hasMotion: false,
      refusalReason: "No swing detected yet.",
      summary: "No coupled oscillation detected yet.",
      durationMs: Math.max(0, gyro[gyro.length - 1]!.t - gyro[0]!.t),
      frames: [],
    };
  }

  // Rolling peak envelope A(t) over ~2s window
  const t0 = gyro[0]!.t;
  const durationMs = Math.max(1, gyro[gyro.length - 1]!.t - t0);
  const halfWin = Math.max(5, Math.round((gyro.length / (durationMs / 1000)) * 1.0));
  const frames: TwinPose[] = centeredTh.map((th, i) => {
    let env = 0;
    for (let j = Math.max(0, i - halfWin); j <= Math.min(centeredTh.length - 1, i + halfWin); j++) {
      env = Math.max(env, Math.abs(centeredTh[j]!));
    }
    const partnerAmp = Math.sqrt(Math.max(0, aMax * aMax - env * env));
    return {
      tMs: gyro[i]!.t - t0,
      angleRad: th,
      amplitude: env,
      partnerAmplitude: partnerAmp,
    };
  });

  return {
    kind: "coupled-pendulums",
    sensorLabel: "Reconstructed from your gyroscope",
    hasMotion: true,
    summary: `Coupled energy exchange tracked (peak amplitude ${((aMax * 180) / Math.PI).toFixed(1)}°).`,
    durationMs,
    frames,
    meta: { aMax },
  };
}

export const coupledPendulumsTwin: TwinSpec = {
  id: "coupled-pendulums",
  kind: "coupled-pendulums",
  sensorLabel: "Reconstructed from your gyroscope",
  reconstruct: reconstructCoupledTrack,
  model(_result, _inputs, track) {
    const aMax = Number(track?.meta?.aMax ?? 0.2);
    return (tMs: number): TwinPose => {
      if (!track?.hasMotion || track.frames.length === 0) return { tMs, partnerAmplitude: 0 };
      const frac = Math.max(0, Math.min(1, tMs / Math.max(1, track.durationMs)));
      const idx = Math.min(track.frames.length - 1, Math.floor(frac * track.frames.length));
      const env = track.frames[idx]!.amplitude ?? 0;
      return { tMs, partnerAmplitude: Math.sqrt(Math.max(0, aMax * aMax - env * env)) };
    };
  },
};
