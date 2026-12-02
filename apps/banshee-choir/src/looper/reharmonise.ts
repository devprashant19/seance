import { SCALES, type ScaleName } from "../audio/scales.js";

/**
 * Same scale step, current scale: a loop sung in one scale re-harmonises when the scale changes.
 * The note nearest to `hz` in `from` keeps its step index in `to` (clamped to the top note).
 */
export function reharmonise(hz: number, from: ScaleName, to: ScaleName): number {
  if (from === to || hz <= 0) return hz;
  const src = SCALES[from];
  let best = 0;
  for (let i = 1; i < src.length; i++) if (Math.abs(src[i]! - hz) < Math.abs(src[best]! - hz)) best = i;
  const dst = SCALES[to];
  return dst[Math.min(best, dst.length - 1)]!;
}
