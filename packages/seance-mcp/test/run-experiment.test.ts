import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { decodeTrace } from "seance-core";
import { runExperiment } from "../src/tools/run-experiment.js";
// The Lab's own experiments: the MCP must give exactly the same answers.
import { pendulumG } from "../../../apps/poltergeist-lab/src/experiments/pendulum-g/index.js";
import { freeFall } from "../../../apps/poltergeist-lab/src/experiments/free-fall/index.js";
import { inputsFromTrace } from "../../../apps/poltergeist-lab/src/lab/trace-inputs.js";

const ROOT = resolve(import.meta.dirname, "../../..");
const PUBLIC = resolve(ROOT, "apps/poltergeist-lab/public/traces");
const FIXTURES = resolve(ROOT, "fixtures/traces");

function labResult(path: string, exp: typeof pendulumG) {
  const raw = JSON.parse(readFileSync(path, "utf8"));
  const dec = decodeTrace(raw);
  const channels: Record<string, { t: number; v: number[] }[]> = {};
  for (const id of exp.channels) {
    const ch = dec.channels.find((c) => c.id === id);
    channels[id] = ch ? ch.t.map((t, i) => ({ t, v: ch.data.map((a) => a[i] ?? 0) })) : [];
  }
  return exp.analyze(channels, inputsFromTrace(exp.id, exp.inputs, raw.inputs));
}

describe("run_experiment uses the real analysis (no canned numbers)", () => {
  const cases: [string, typeof pendulumG][] = [
    [resolve(PUBLIC, "pendulum-android.seance"), pendulumG],
    [resolve(PUBLIC, "pendulum-iphone.seance"), pendulumG],
    [resolve(PUBLIC, "freefall-50cm.seance"), freeFall],
    // real phone drops recorded through the MCP (record_trace) during the Kiro evidence run
    ...readdirSync(FIXTURES).filter((f) => f.endsWith(".seance")).map((f) => [resolve(FIXTURES, f), freeFall] as [string, typeof pendulumG]),
  ];

  for (const [path, exp] of cases) {
    it(`${exp.id}: ${path.split(/[\/]/).pop()} matches the Lab`, async () => {
      const lab = labResult(path, exp);
      const mcp = await runExperiment({ tracePath: path, experimentId: exp.id });
      expect(mcp.measured).toBeCloseTo(lab.measured, 9);
      expect(mcp.uncertainty).toBeCloseTo(lab.uncertainty, 9);
    });
  }

  it("different traces give different free-fall heights (the old tool always said 0.48 m)", async () => {
    const a = await runExperiment({ tracePath: resolve(PUBLIC, "freefall-50cm.seance"), experimentId: "free-fall" });
    expect(a.measured).not.toBe(0.48);
    expect(a.measured).toBeGreaterThan(0.3);
    expect(a.measured).toBeLessThan(0.55);
  });

  it("experiments it cannot analyse return no measurement instead of an invented one", async () => {
    const r = await runExperiment({ tracePath: resolve(PUBLIC, "pendulum-iphone.seance"), experimentId: "singing-ruler" });
    expect(r.measured).toBe(0);
    expect(r.confidence).toBe("none");
    expect(r.warnings.join(" ")).toMatch(/not by this MCP tool/);
  });
});
