import { readFileSync } from "node:fs";
import { decodeTrace } from "seance-core";
import { analyzePendulum } from "../experiments/pendulum-g/analysis.js";
import { pendulumUncertainty } from "../experiments/pendulum-g/uncertainty.js";
import { analyzeFreeFall } from "../experiments/free-fall/analysis.js";
import { freeFallUncertainty } from "../experiments/free-fall/uncertainty.js";

export interface RunExperimentInput {
  tracePath: string;
  experimentId?: string;
  inputs?: Record<string, number>;
}

export interface RunExperimentResult {
  experimentId: string;
  measured: number;
  uncertainty: number;
  unit: string;
  reference?: number;
  percentError?: number;
  confidence: string;
  warnings: string[];
}

export async function runExperiment(input: RunExperimentInput): Promise<RunExperimentResult> {
  const raw = readFileSync(input.tracePath, "utf-8");
  const data: unknown = JSON.parse(raw);
  const trace = decodeTrace(data);
  const expId = input.experimentId ?? trace.experiment ?? "unknown";

  const warnings: string[] = [];

  const totalSamples = trace.channels.reduce((sum, ch) => sum + ch.t.length, 0);

  if (totalSamples < 50) {
    warnings.push("Low sample count — results may be unreliable");
  }

  // Trace inputs may be bare numbers or { value, uncertainty, unit }; short names (L, h) are accepted.
  const traceInputs: Record<string, number> = {};
  for (const [k, v] of Object.entries((trace.inputs ?? {}) as Record<string, unknown>)) {
    if (typeof v === "number") traceInputs[k] = v;
    else if (v && typeof v === "object" && typeof (v as { value?: unknown }).value === "number") traceInputs[k] = (v as { value: number }).value;
  }
  const mergedInputs: Record<string, number> = { ...traceInputs, ...input.inputs };
  const pick = (...keys: string[]): number | undefined => keys.map((k) => mergedInputs[k]).find((v) => typeof v === "number");
  const samplesOf = (...ids: string[]) => {
    const ch = ids.map((id) => trace.channels.find((c) => c.id === id)).find(Boolean);
    return ch ? ch.t.map((t, i) => ({ t, v: ch.data.map((axis) => axis[i] ?? 0) })) : [];
  };

  let measured = 0;
  let uncertainty = 0;
  let unit = "";
  let reference: number | undefined;
  let confidence = "medium";

  if (expId === "pendulum-g") {
    // Same analysis as the Lab: period from gyro zero-crossings, corrected for amplitude and phone length.
    const L = pick("length", "stringLength", "L") ?? 1.0;
    const hPhone = pick("phoneHeight", "hPhone") ?? 0.15;
    const deltaL = pick("deltaL", "dL") ?? 0.005;
    const gyro = samplesOf("gyro");
    const r = analyzePendulum(gyro, { lengthM: L, phoneHeightM: hPhone });
    unit = "m/s^2";
    reference = 9.81;
    if (r.periodS > 0) {
      measured = r.g;
      uncertainty = pendulumUncertainty(L, deltaL, r.periodS, r.periodUncS, r.g).deltaG;
      confidence = uncertainty / measured < 0.03 ? "high" : uncertainty / measured < 0.2 ? "medium" : "low";
    } else {
      warnings.push("No steady swing found in the gyro channel: no measurement.");
      confidence = "none";
    }
  } else if (expId === "free-fall") {
    // Same analysis as the Lab: the longest window where |accelG| < 2 m/s^2 is the fall; h = g t^2 / 2.
    // accelG INCLUDES gravity (about 9.8 m/s^2 at rest, about 0 in free fall); "accel" (gravity removed) cannot be used.
    const accelG = samplesOf("accelG");
    const deltaT = pick("deltaT") ?? 0.005;
    reference = pick("referenceH", "h");
    unit = "m";
    if (accelG.length === 0) {
      warnings.push('No "accelG" channel (acceleration including gravity): free fall cannot be detected.');
      confidence = "none";
    } else {
      const r = analyzeFreeFall(accelG);
      if (r.fallTimeS > 0) {
        const dtMs = (accelG[accelG.length - 1]!.t - accelG[0]!.t) / Math.max(1, accelG.length - 1);
        measured = r.h;
        uncertainty = freeFallUncertainty(r.h, r.fallTimeS, deltaT, dtMs).deltaH;
      } else {
        warnings.push("No free fall detected (|accelG| never stayed below 2 m/s^2 for 0.1 s): no measurement.");
        confidence = "none";
      }
    }
  } else {
    // Never invent a result: experiments without an MCP implementation say so.
    warnings.push(`Unknown experiment: ${expId}`);
    if (["singing-ruler", "spin-find-chip", "board-modes", "coupled-pendulums", "gate-period", "gate-rpm", "gate-speed"].includes(expId)) {
      warnings.push(`${expId} is analysed in the Poltergeist Lab app (replay mode), not by this MCP tool yet.`);
    }
    measured = 0;
    uncertainty = 0;
    unit = "unknown";
    confidence = "none";
  }

  const percentError = reference !== undefined && reference !== 0 && measured > 0
    ? Math.abs(measured - reference) / reference * 100
    : undefined;

  return {
    experimentId: expId,
    measured,
    uncertainty,
    unit,
    reference,
    percentError,
    confidence,
    warnings,
  };
}
