import { q } from "seance-core";
import type { TwinChannels, TwinPose, TwinSpec, TwinTrack } from "../../lab/twin/types.js";
import { analyzePendulum, dominantAxis } from "./analysis.js";

const HIGH_PASS_HZ = 0.05;

/**
 * Reconstruct θ(t) = ∫ω dt along the dominant gyro axis, removing constant bias
 * and slow drift with a ~0.05 Hz high-pass filter.
 */
export function reconstructPendulumTrack(
  channels: TwinChannels,
  inputs: Record<string, number>,
): TwinTrack {
  const gyro = channels.gyro ?? [];
  const lengthM = q(inputs.length ?? inputs.d ?? 0.6, "m");
  const phoneHeightM = q(inputs.phoneHeight ?? inputs.a ?? 0.15, "m");

  if (gyro.length < 10) {
    return {
      kind: "pendulum",
      sensorLabel: "Reconstructed from your gyroscope",
      hasMotion: false,
      refusalReason: "Waiting for gyroscope swing data…",
      summary: "No gyroscope swing data yet.",
      durationMs: 0,
      frames: [],
      meta: { lengthM },
    };
  }

  const axis = dominantAxis(gyro);
  const rawOmega = gyro.map((s) => s.v[axis] ?? 0);
  const meanOmega = rawOmega.reduce((a, b) => a + b, 0) / rawOmega.length;
  const centeredOmega = rawOmega.map((w) => w - meanOmega);

  // Trapezoidal integration
  const thetaRaw: number[] = [0];
  for (let i = 1; i < gyro.length; i++) {
    const dtS = Math.max(0, (gyro[i]!.t - gyro[i - 1]!.t) / 1000);
    const prev = thetaRaw[i - 1]!;
    thetaRaw.push(prev + 0.5 * (centeredOmega[i - 1]! + centeredOmega[i]!) * dtS);
  }

  // Zero-phase (forward + backward) 1-pole high-pass filter at 0.05 Hz to bound drift with zero phase lag
  const rawMean = thetaRaw.reduce((a, b) => a + b, 0) / thetaRaw.length;
  const centered = thetaRaw.map((v) => v - rawMean);
  const fwd = new Float64Array(centered.length);
  fwd[0] = centered[0]!;
  for (let i = 1; i < gyro.length; i++) {
    const dtS = Math.max(1e-4, (gyro[i]!.t - gyro[i - 1]!.t) / 1000);
    const alpha = 1 / (1 + 2 * Math.PI * HIGH_PASS_HZ * dtS);
    fwd[i] = alpha * (fwd[i - 1]! + (centered[i]! - centered[i - 1]!));
  }
  const bwd = new Float64Array(centered.length);
  bwd[centered.length - 1] = fwd[centered.length - 1]!;
  for (let i = centered.length - 2; i >= 0; i--) {
    const dtS = Math.max(1e-4, (gyro[i + 1]!.t - gyro[i]!.t) / 1000);
    const alpha = 1 / (1 + 2 * Math.PI * HIGH_PASS_HZ * dtS);
    bwd[i] = alpha * (bwd[i + 1]! + (fwd[i]! - fwd[i + 1]!));
  }

  let bwdMean = 0;
  for (let i = 0; i < bwd.length; i++) bwdMean += bwd[i]!;
  bwdMean /= bwd.length;
  const theta = Array.from(bwd, (v) => v - bwdMean);

  let maxAbs = 0;
  for (const v of theta) maxAbs = Math.max(maxAbs, Math.abs(v));

  const t0 = gyro[0]!.t;
  const durationMs = Math.max(0, gyro[gyro.length - 1]!.t - t0);
  const analysis = analyzePendulum(gyro, { lengthM, phoneHeightM });

  // Find first upward zero-crossing of θ for phase alignment with theory ghost
  let firstZeroMs = 0;
  for (let i = 1; i < theta.length; i++) {
    if (theta[i - 1]! <= 0 && theta[i]! > 0) {
      const frac = (0 - theta[i - 1]!) / (theta[i]! - theta[i - 1]! || 1);
      firstZeroMs = gyro[i - 1]!.t - t0 + frac * (gyro[i]!.t - gyro[i - 1]!.t);
      break;
    }
  }

  const hasMotion = maxAbs > 0.015; // ~0.85 deg minimum swing
  const frames: TwinPose[] = gyro.map((s, i) => ({
    tMs: s.t - t0,
    angleRad: theta[i]!,
  }));

  const ampDeg = ((analysis.amplitudeRad || maxAbs) * 180) / Math.PI;
  const summary = hasMotion
    ? `Pendulum swinging ±${ampDeg.toFixed(1)}° on ${lengthM.toFixed(2)} m string${analysis.periodS > 0 ? `, period ${analysis.periodS.toFixed(2)} s` : ""}.`
    : "Pendulum is still — swing gently to reconstruct motion.";

  return {
    kind: "pendulum",
    sensorLabel: "Reconstructed from your gyroscope",
    hasMotion,
    refusalReason: hasMotion ? undefined : "No swing detected yet — swing the phone gently.",
    summary,
    durationMs,
    frames,
    meta: {
      lengthM,
      amplitudeRad: analysis.amplitudeRad || maxAbs,
      periodS: analysis.periodS > 0 ? analysis.periodS : 2 * Math.PI * Math.sqrt(lengthM / 9.81),
      firstZeroMs,
      maxAngleRad: maxAbs,
    },
  };
}

export const pendulumTwin: TwinSpec = {
  id: "pendulum-g",
  kind: "pendulum",
  sensorLabel: "Reconstructed from your gyroscope",
  reconstruct: reconstructPendulumTrack,
  model(result, inputs, track) {
    const lengthM = q(inputs.length ?? inputs.d ?? 0.6, "m");
    const g = result && result.measured > 0 ? result.measured : 9.81;
    const periodS = (track?.meta?.periodS as number | undefined) || 2 * Math.PI * Math.sqrt(lengthM / g);
    const ampRad = (track?.meta?.amplitudeRad as number | undefined) ?? 0.2;
    const firstZeroMs = (track?.meta?.firstZeroMs as number | undefined) ?? 0;

    return (tMs: number): TwinPose => {
      if (!track?.hasMotion || periodS <= 0) return { tMs, angleRad: 0 };
      const tS = (tMs - firstZeroMs) / 1000;
      // cos(2πt/T - π/2) == sin(2πt/T): zero with positive slope at firstZeroMs
      const angleRad = ampRad * Math.cos((2 * Math.PI * tS) / periodS - Math.PI / 2);
      return { tMs, angleRad };
    };
  },
};
