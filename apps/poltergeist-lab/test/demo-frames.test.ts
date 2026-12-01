import { describe, it, expect } from "vitest";
import { getExperiments } from "../src/lab/registry.js";
import { DEMO_SPECS, getDemoFrameState } from "../src/lab/demo-frames.js";

describe("Animated Demo Frames & References", () => {
  it("provides a complete DemoSpec with 4 keyframes and reference markers for every experiment", () => {
    const experiments = getExperiments();
    expect(experiments.length).toBeGreaterThanOrEqual(9);

    for (const exp of experiments) {
      const spec = DEMO_SPECS[exp.id];
      expect(spec, `Missing DEMO_SPECS entry for ${exp.id}`).toBeDefined();
      expect(spec!.keyframes.length).toBe(4);
      expect(spec!.references.length).toBeGreaterThanOrEqual(3);
      expect(spec!.durationMs).toBeGreaterThan(0);

      // Verify contiguous [0, 1] keyframe coverage
      expect(spec!.keyframes[0]!.tStart).toBe(0);
      expect(spec!.keyframes[spec!.keyframes.length - 1]!.tEnd).toBe(1);
      for (let i = 0; i < spec!.keyframes.length; i++) {
        const kf = spec!.keyframes[i]!;
        expect(kf.tEnd).toBeGreaterThan(kf.tStart);
        if (i > 0) {
          expect(kf.tStart).toBeCloseTo(spec!.keyframes[i - 1]!.tEnd, 6);
        }
      }
    }
  });

  it("interpolates valid frame states across [0, 1] and clamps out-of-range progress", () => {
    for (const id of Object.keys(DEMO_SPECS)) {
      const start = getDemoFrameState(id, -0.2);
      const mid = getDemoFrameState(id, 0.5);
      const end = getDemoFrameState(id, 1.5);

      expect(start).not.toBeNull();
      expect(start!.progress).toBe(0);
      expect(start!.activeStepIndex).toBe(0);

      expect(mid).not.toBeNull();
      expect(mid!.progress).toBe(0.5);
      expect(mid!.phaseProgress).toBeGreaterThanOrEqual(0);
      expect(mid!.phaseProgress).toBeLessThanOrEqual(1);

      expect(end).not.toBeNull();
      expect(end!.progress).toBe(1);
      expect(end!.activeStepIndex).toBe(3);
    }
  });
});
