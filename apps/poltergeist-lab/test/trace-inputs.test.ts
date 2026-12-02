import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { decodeTrace } from "seance-core";
import { inputsFromTrace, resolveInputKey } from "../src/lab/trace-inputs.js";
import { pendulumG } from "../src/experiments/pendulum-g/index.js";
import { freeFall } from "../src/experiments/free-fall/index.js";
import { spinFindChip } from "../src/experiments/spin-find-chip/index.js";
import { singingRuler } from "../src/experiments/singing-ruler/index.js";
import { gatePeriod } from "../src/experiments/gate-period/index.js";
import { coupledPendulums } from "../src/experiments/coupled-pendulums/index.js";
import { boardModes } from "../src/experiments/board-modes/index.js";

const EXPERIMENTS = [pendulumG, freeFall, spinFindChip, singingRuler, gatePeriod, coupledPendulums, boardModes];
const TRACES_DIR = resolve(import.meta.dirname, "..", "public", "traces");
const traceFiles = readdirSync(TRACES_DIR).filter((f) => f.endsWith(".seance"));
const load = (f: string) => JSON.parse(readFileSync(resolve(TRACES_DIR, f), "utf-8")) as Record<string, unknown>;

/** Same channel assembly as ExperimentRunner's replay path. */
function channelsFor(trace: Record<string, unknown>, ids: readonly string[]) {
  const decoded = decodeTrace(trace as Parameters<typeof decodeTrace>[0]);
  const out: Record<string, { t: number; v: readonly number[] }[]> = {};
  for (const id of ids) {
    const ch = decoded.channels.find((c) => c.id === id)
      ?? (id === "accelG" ? decoded.channels.find((c) => c.id === "accel") : undefined)
      ?? (id === "accel" ? decoded.channels.find((c) => c.id === "accelG") : undefined);
    out[id] = ch ? ch.t.map((t, i) => ({ t, v: ch.data.map((axis) => axis[i] ?? 0) })) : [];
  }
  return out;
}

describe("trace inputs → experiment inputs", () => {
  it("maps the short physics names used by recorded traces", () => {
    expect(resolveInputKey("pendulum-g", pendulumG.inputs, "L")).toBe("length");
    expect(resolveInputKey("free-fall", freeFall.inputs, "h")).toBe("referenceH");
    expect(resolveInputKey("pendulum-g", pendulumG.inputs, "length")).toBe("length");
    expect(resolveInputKey("pendulum-g", pendulumG.inputs, "nonsense")).toBeUndefined();
  });

  it("reads { value } objects and keeps defaults for missing inputs", () => {
    const inputs = inputsFromTrace("pendulum-g", pendulumG.inputs, { L: { value: 0.62, uncertainty: 0.005, unit: "m" } });
    expect(inputs["length"]).toBe(0.62);
    expect(inputs["phoneHeight"]).toBe(0.15);
  });

  it("every input in every bundled trace maps to a real experiment input (no silent defaults)", () => {
    for (const f of traceFiles) {
      const t = load(f);
      const exp = EXPERIMENTS.find((e) => e.id === t["experiment"]);
      const raw = (t["inputs"] ?? {}) as Record<string, unknown>;
      if (!exp) continue;
      for (const k of Object.keys(raw)) {
        expect(resolveInputKey(exp.id, exp.inputs, k), `${f}: input "${k}" maps to nothing in ${exp.id}`).toBeDefined();
      }
    }
  });

  it("every bundled trace uses the standard axis-major channel layout", () => {
    for (const f of traceFiles) {
      const decoded = decodeTrace(load(f) as Parameters<typeof decodeTrace>[0]);
      for (const ch of decoded.channels) {
        expect(ch.data.length, `${f}/${ch.id}: data must be [axis][sample]`).toBeLessThanOrEqual(8);
        for (const axis of ch.data) expect(axis.length, `${f}/${ch.id}: one value per timestamp`).toBe(ch.t.length);
      }
    }
  });

  it("every bundled demo trace replays through its experiment to the value the manifest promises", () => {
    const manifest = load("bundled.json") as unknown as {
      traces: { id: string; experiment: string; expected: { reference: number; tolerance: number }; cursed?: boolean }[];
    };
    for (const entry of manifest.traces) {
      if (entry.cursed || entry.id.includes("cursed")) continue; // the cursed demo is meant to be refused
      const exp = EXPERIMENTS.find((e) => e.id === entry.experiment);
      expect(exp, `${entry.id}: unknown experiment ${entry.experiment}`).toBeDefined();
      const t = load(`${entry.id}.seance`);
      const result = exp!.analyze(channelsFor(t, exp!.channels), inputsFromTrace(exp!.id, exp!.inputs, t["inputs"]));
      expect(
        Math.abs(result.measured - entry.expected.reference),
        `${entry.id}: measured ${result.measured} ± ${result.uncertainty}, expected ${entry.expected.reference} ± ${entry.expected.tolerance}`,
      ).toBeLessThanOrEqual(entry.expected.tolerance);
    }
  });
});
