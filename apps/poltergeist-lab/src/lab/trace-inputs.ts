/**
 * Map a recorded trace's `inputs` block onto an experiment's input keys.
 *
 * Traces written by the sensor probe and older tools use short physics names (`L` for string length,
 * `h` for drop height), while experiments declare descriptive keys (`length`, `referenceH`). Without
 * this mapping, replay silently fell back to the defaults (e.g. L = 1.00 m instead of the recorded
 * 0.62 m) and reported a wildly wrong g. Unknown keys are ignored; experiment defaults fill the rest.
 */
import type { InputSpec } from "seance-core";

/** Per-experiment aliases: trace key → experiment input key. */
export const TRACE_INPUT_ALIASES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "pendulum-g": { L: "length", stringLength: "length", dL: "deltaL", hPhone: "phoneHeight" },
  "gate-period": { L: "length", stringLength: "length" },
  "free-fall": { h: "referenceH", height: "referenceH", dt: "deltaT" },
  "singing-ruler": { L: "length", overhang: "length" },
};

/** A trace input value: a bare number or `{ value, uncertainty?, unit? }`. */
function numericValue(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v && typeof v === "object" && "value" in v) {
    const n = (v as { value: unknown }).value;
    if (typeof n === "number" && Number.isFinite(n)) return n;
  }
  return undefined;
}

/** Resolve a trace input key to the experiment's key, or undefined if the experiment has no such input. */
export function resolveInputKey(experimentId: string, specs: readonly InputSpec[], key: string): string | undefined {
  const known = new Set(specs.map((s) => s.key));
  if (known.has(key)) return key;
  const alias = TRACE_INPUT_ALIASES[experimentId]?.[key];
  return alias && known.has(alias) ? alias : undefined;
}

/** Experiment defaults, overridden by every trace input that maps to a known key. */
export function inputsFromTrace(experimentId: string, specs: readonly InputSpec[], rawInputs: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  for (const spec of specs) out[spec.key] = spec.defaultValue;
  if (!rawInputs || typeof rawInputs !== "object") return out;
  for (const [k, v] of Object.entries(rawInputs as Record<string, unknown>)) {
    const key = resolveInputKey(experimentId, specs, k);
    const n = numericValue(v);
    if (key && n !== undefined) out[key] = n;
  }
  return out;
}
