import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { judge, MAX_RELATIVE_UNCERTAINTY } from "../src/oracle/index.js";
import type { ExperimentResult, TraceStats } from "../src/oracle/types.js";

const cleanStats: TraceStats = {
  rateHz: 50,
  jitterPct: 3,
  dropouts: 0,
  dropoutPct: 0,
  durationS: 10,
  calibrated: true,
  noiseFloor: 0.01,
};

describe("Oracle property-based tests", () => {
  it("P-LAB-7: any result with relative uncertainty > 20% never yields 'approves'", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.1, max: 1000, noNaN: true, noDefaultInfinity: true }),
        fc.double({ min: MAX_RELATIVE_UNCERTAINTY + 1e-4, max: 5, noNaN: true, noDefaultInfinity: true }),
        fc.double({ min: 0.1, max: 1000, noNaN: true, noDefaultInfinity: true }),
        (measured, relUnc, reference) => {
          const result: ExperimentResult = {
            measured,
            uncertainty: measured * relUnc,
            reference,
            referenceUncertainty: 0.001,
            unit: "m/s^2",
            quantity: "g",
          };
          const v = judge(result, cleanStats, [], []);
          expect(v.tier).not.toBe("approves");
          expect(v.tier).toBe("uncertain");
        },
      ),
    );
  });
});
