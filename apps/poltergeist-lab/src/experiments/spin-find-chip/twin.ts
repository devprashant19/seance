import { q } from "seance-core";
import type { TwinChannels, TwinPose, TwinSpec, TwinTrack } from "../../lab/twin/types.js";
import { analyzeSpinFindChip } from "./analysis.js";

export function reconstructSpinTrack(
  channels: TwinChannels,
  inputs: Record<string, number>,
): TwinTrack {
  const gyro = channels.gyro ?? [];
  const accel = channels.accelG ?? channels.accel ?? [];
  const phoneWidth = q(inputs.phoneWidth ?? 0.072, "m");
  const phoneHeight = q(inputs.phoneHeight ?? 0.15, "m");

  if (gyro.length < 10 || accel.length < 10) {
    return {
      kind: "spin",
      sensorLabel: "Reconstructed from your gyroscope + accelerometer",
      hasMotion: false,
      refusalReason: "No spin detected",
      summary: "No spin detected.",
      durationMs: 0,
      frames: [],
    };
  }

  const res = analyzeSpinFindChip(gyro, accel, phoneWidth, phoneHeight);
  if (res.spinsUsed === 0) {
    return {
      kind: "spin",
      sensorLabel: "Reconstructed from your gyroscope + accelerometer",
      hasMotion: false,
      refusalReason: "No spin detected",
      summary: "No spin detected.",
      durationMs: Math.max(0, gyro[gyro.length - 1]!.t - gyro[0]!.t),
      frames: [],
    };
  }

  const t0 = gyro[0]!.t;
  const durationMs = Math.max(0, gyro[gyro.length - 1]!.t - t0);
  const frames: TwinPose[] = [];
  let angleRad = 0;
  for (let i = 0; i < gyro.length; i++) {
    if (i > 0) {
      const dtS = Math.max(0, (gyro[i]!.t - gyro[i - 1]!.t) / 1000);
      const wPrev = gyro[i - 1]!.v[2] ?? 0;
      const wCurr = gyro[i]!.v[2] ?? 0;
      angleRad += 0.5 * (wPrev + wCurr) * dtS;
    }
    frames.push({
      tMs: gyro[i]!.t - t0,
      angleRad,
      chipRadiusM: res.distance,
    });
  }

  return {
    kind: "spin",
    sensorLabel: "Reconstructed from your gyroscope + accelerometer",
    hasMotion: true,
    summary: `Spinning at ${res.meanSpinRateHz.toFixed(1)} rev/s; chip offset r = ${(res.distance * 100).toFixed(2)} cm.`,
    durationMs,
    frames,
    meta: {
      rxM: res.rx,
      ryM: res.ry,
      chipRadiusM: res.distance,
      meanSpinRateHz: res.meanSpinRateHz,
      phoneWidth,
      phoneHeight,
    },
  };
}

export const spinTwin: TwinSpec = {
  id: "spin-find-chip",
  kind: "spin",
  sensorLabel: "Reconstructed from your gyroscope + accelerometer",
  reconstruct: reconstructSpinTrack,
  model(result, _inputs, track) {
    const rateHz = Number(track?.meta?.meanSpinRateHz ?? 2);
    const r = result && result.measured > 0 ? result.measured : Number(track?.meta?.chipRadiusM ?? 0.02);
    return (tMs: number): TwinPose => {
      if (!track?.hasMotion) return { tMs, angleRad: 0, chipRadiusM: 0 };
      return {
        tMs,
        angleRad: 2 * Math.PI * rateHz * (tMs / 1000),
        chipRadiusM: r,
      };
    };
  },
};
