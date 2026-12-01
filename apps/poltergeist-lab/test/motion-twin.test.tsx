import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, vi, afterEach } from "vitest";
import fc from "fast-check";
import { renderToStaticMarkup } from "react-dom/server";
import { detectCrossings, decodeTrace } from "seance-core";
import { pendulumTwin } from "../src/experiments/pendulum-g/twin.js";
import { freeFallTwin } from "../src/experiments/free-fall/twin.js";
import { spinTwin } from "../src/experiments/spin-find-chip/twin.js";
import { gatePeriodTwin } from "../src/experiments/gate-period/twin.js";
import { gateRpmTwin } from "../src/experiments/gate-rpm/twin.js";
import { gateSpeedTwin } from "../src/experiments/gate-speed/twin.js";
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

  it("P-TWIN-2: free-fall drop of height h gives landing time √(2h/g) ± one sample", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.25, max: 2.0, noNaN: true, noDefaultInfinity: true }),
        (hM) => {
          const g = 9.80665;
          const dtMs = 5; // 200 Hz
          const fallMs = Math.sqrt((2 * hM) / g) * 1000;
          const tStart = 200;
          const tEnd = tStart + fallMs;
          const accel = Array.from({ length: 240 }, (_, i) => {
            const t = i * dtMs;
            const inFall = t >= tStart && t <= tEnd;
            const isImpact = t > tEnd && t <= tEnd + 30;
            return { t, v: [0, 0, inFall ? 0.1 : isImpact ? 25 : g] };
          });

          const track = freeFallTwin.reconstruct({ accelG: accel }, {});
          expect(track.hasMotion).toBe(true);
          const estTimeS = Number(track.meta?.fallTimeS ?? 0);
          const expectedS = Math.sqrt((2 * hM) / g);
          expect(Math.abs(estTimeS - expectedS)).toBeLessThanOrEqual(dtMs / 1000 + 1e-6);
        },
      ),
      { seed: 777, numRuns: 20 },
    );
  });

  it("P-TWIN-3: spin recovers r = a_c/ω² within tolerance; still/empty trace never produces motion or radius", () => {
    // Still & empty never produce motion or radius
    expect(spinTwin.reconstruct({}, {}).hasMotion).toBe(false);
    const still = Array.from({ length: 150 }, (_, i) => ({ t: i * 10, v: [0, 0, 0] }));
    const stillTrack = spinTwin.reconstruct({ gyro: still, accelG: still }, {});
    expect(stillTrack.hasMotion).toBe(false);
    expect(stillTrack.refusalReason).toBe("No spin detected");

    fc.assert(
      fc.property(
        fc.double({ min: 0.005, max: 0.035, noNaN: true, noDefaultInfinity: true }),
        fc.double({ min: 8, max: 18, noNaN: true, noDefaultInfinity: true }),
        (rTrue, omega) => {
          const dtMs = 10; // 100 Hz
          const n = 220; // 2.2 s > MIN_SAMPLES
          const gyro = Array.from({ length: n }, (_, i) => ({
            t: i * dtMs,
            v: [0, 0, omega + 0.001 * Math.sin(i * 0.7)],
          }));
          // Centripetal acceleration a_c = -omega^2 * rx on x-axis
          const accelG = Array.from({ length: n }, (_, i) => ({
            t: i * dtMs,
            v: [-(omega * omega) * rTrue, 0, 9.81],
          }));

          const track = spinTwin.reconstruct({ gyro, accelG }, {});
          expect(track.hasMotion).toBe(true);
          const rEst = Number(track.meta?.chipRadiusM ?? 0);
          expect(Math.abs(rEst - rTrue)).toBeLessThan(0.004);
        },
      ),
      { seed: 888, numRuns: 15 },
    );
  });

  it("P-TWIN-4: gate trio crossings equal the input camera.gate event timestamps exactly", () => {
    const spikeTs = [200, 1200, 2200, 3200];
    const gateFrames = Array.from({ length: 120 }, (_, i) => {
      const t = i * 33;
      const isSpike = spikeTs.some((st) => Math.abs(t - st) < 17);
      return { t, v: [isSpike ? 100 : 0, 0] };
    });
    const expectedTs = detectCrossings(
      gateFrames.map((f) => ({ t: f.t, v: f.v[0] ?? 0 })),
      0,
      15,
      2.5,
    )
      .filter((c) => c.direction === "enter")
      .map((c) => c.t);

    const periodTrack = gatePeriodTwin.reconstruct({ "camera.gate": gateFrames }, { length: 1.0 });
    expect(periodTrack.hasMotion).toBe(true);
    expect(periodTrack.events).toHaveLength(spikeTs.length);
    expect(periodTrack.events).toEqual(expectedTs);

    const rpmTrack = gateRpmTwin.reconstruct({ "camera.gate": gateFrames }, { spokes: 4 });
    expect(rpmTrack.hasMotion).toBe(true);
    expect(rpmTrack.events).toEqual(expectedTs);

    const twoGateFrames = [
      { t: 100, v: [0, 0] },
      { t: 250, v: [80, 0] },
      { t: 450, v: [0, 90] },
      { t: 600, v: [0, 0] },
    ];
    const speedTrack = gateSpeedTwin.reconstruct({ "camera.gate": twoGateFrames }, { distance: 0.2 });
    expect(speedTrack.hasMotion).toBe(true);
    expect(speedTrack.events).toEqual([250, 450]);
  });

  it("P-TWIN-6b: all 9 experiments in the lab have a registered twin and render", () => {
    const allIds = [
      "pendulum-g",
      "free-fall",
      "spin-find-chip",
      "gate-period",
      "gate-rpm",
      "gate-speed",
      "board-modes",
      "singing-ruler",
      "coupled-pendulums",
    ];
    for (const id of allIds) {
      expect(getTwinSpec(id)).toBeDefined();
      const html = renderToStaticMarkup(
        <MotionTwin experimentId={id} channels={{}} inputs={{}} />,
      );
      expect(html).toContain('data-testid="motion-twin"');
    }
  });

  it("P-TWIN-7: every bundled trace in public/traces/ produces a valid track (non-empty when motion exists, honest refusal otherwise)", () => {
    const tracesDir = path.resolve(import.meta.dirname, "../public/traces");
    const manifest = JSON.parse(
      fs.readFileSync(path.join(tracesDir, "bundled.json"), "utf8"),
    ) as { traces: Array<{ id: string; file: string; experiment: string }> };

    let withMotion = 0;
    for (const entry of manifest.traces) {
      const tracePath = path.join(tracesDir, `${entry.id}.seance`);
      const raw = JSON.parse(fs.readFileSync(tracePath, "utf8"));
      const decoded = decodeTrace(raw);
      const spec = getTwinSpec(entry.experiment);
      expect(spec, `Missing twin for ${entry.experiment}`).toBeDefined();

      const channels: Record<string, Array<{ t: number; v: number[] }>> = {};
      for (const ch of decoded.channels) {
        channels[ch.id] = Array.from(ch.t, (t, i) => ({
          t,
          v: ch.data.map((axis) => axis[i] ?? 0),
        }));
      }
      const numericInputs = Object.fromEntries(
        Object.entries(decoded.inputs ?? {}).filter(([, v]) => typeof v === "number"),
      ) as Record<string, number>;
      const track = spec!.reconstruct(channels, numericInputs);
      expect(track.summary).toBeTruthy();
      if (track.hasMotion) {
        expect(track.frames.length, `Empty track for ${entry.file}`).toBeGreaterThan(0);
        withMotion++;
      } else {
        expect(track.refusalReason).toBeTruthy();
      }
    }
    expect(withMotion).toBeGreaterThanOrEqual(4);
  });
});
