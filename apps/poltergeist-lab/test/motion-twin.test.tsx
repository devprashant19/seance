import { describe, it, expect, vi, afterEach } from "vitest";
import fc from "fast-check";
import { renderToStaticMarkup } from "react-dom/server";
import { pendulumTwin } from "../src/experiments/pendulum-g/twin.js";
import { MotionTwin } from "../src/lab/twin/MotionTwin.js";
import { listTwinExperimentIds, getTwinSpec } from "../src/lab/twin/registry.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Motion Twin — Phase 1 (pendulum-g + renderer)", () => {
  it("P-TWIN-1: synthetic ω with noise + constant bias recovers θ amplitude within 5% and bounds drift over 30 s", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.12, max: 0.45, noNaN: true, noDefaultInfinity: true }),
        fc.double({ min: 1.0, max: 2.2, noNaN: true, noDefaultInfinity: true }),
        fc.double({ min: -0.08, max: 0.08, noNaN: true, noDefaultInfinity: true }),
        (ampRad, periodS, bias) => {
          const rateHz = 50;
          const totalS = 30;
          const omega0 = (2 * Math.PI) / periodS;
          const gyro = Array.from({ length: totalS * rateHz }, (_, i) => {
            const tS = i / rateHz;
            const noise = 0.005 * ampRad * omega0 * Math.sin(37.3 * tS);
            const w = ampRad * omega0 * Math.cos(omega0 * tS) + bias + noise;
            return { t: tS * 1000, v: [0, w, 0] };
          });

          const track = pendulumTwin.reconstruct({ gyro }, { length: 0.8 });
          expect(track.hasMotion).toBe(true);
          expect(track.sensorLabel).toBe("Reconstructed from your gyroscope");

          const steady = track.frames.slice(rateHz * 3, -rateHz * 3).map((f) => f.angleRad ?? 0);
          const rms = Math.sqrt(steady.reduce((s, v) => s + v * v, 0) / steady.length);
          const estAmp = rms * Math.SQRT2;
          expect(Math.abs(estAmp - ampRad) / ampRad).toBeLessThan(0.05);

          const first10 = steady.slice(0, rateHz * 10);
          const last10 = steady.slice(-rateHz * 10);
          const meanFirst = first10.reduce((a, b) => a + b, 0) / first10.length;
          const meanLast = last10.reduce((a, b) => a + b, 0) / last10.length;
          expect(Math.abs(meanLast - meanFirst)).toBeLessThan(0.25 * ampRad);
        },
      ),
      { seed: 4242, numRuns: 20 },
    );
  });

  it("P-TWIN-5: reconstruction is deterministic across all registered twins", () => {
    for (const id of listTwinExperimentIds()) {
      const spec = getTwinSpec(id)!;
      const sampleChannels = {
        gyro: Array.from({ length: 100 }, (_, i) => ({
          t: i * 20,
          v: [0, 0.5 * Math.sin(i * 0.2), 0],
        })),
      };
      const t1 = spec.reconstruct(sampleChannels, { length: 0.6 });
      const t2 = spec.reconstruct(sampleChannels, { length: 0.6 });
      expect(t1).toEqual(t2);
    }
  });

  it("P-TWIN-6: MotionTwin renders for every registered id and shows reduced-motion fallback", () => {
    for (const id of listTwinExperimentIds()) {
      const html = renderToStaticMarkup(
        <MotionTwin experimentId={id} channels={{}} inputs={{ length: 0.6 }} />,
      );
      expect(html).toContain('data-testid="motion-twin"');
    }

    vi.stubGlobal("window", {
      matchMedia: (query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });

    const gyro = Array.from({ length: 120 }, (_, i) => ({
      t: i * 20,
      v: [0, 0.8 * Math.sin(i * 0.15), 0],
    }));
    const reducedHtml = renderToStaticMarkup(
      <MotionTwin experimentId="pendulum-g" channels={{ gyro }} inputs={{ length: 0.6 }} />,
    );
    expect(reducedHtml).toContain('data-testid="motion-twin-reduced"');
  });
});
