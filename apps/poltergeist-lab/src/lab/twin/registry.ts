import type { TwinSpec } from "./types.js";
import { pendulumTwin } from "../../experiments/pendulum-g/twin.js";
import { freeFallTwin } from "../../experiments/free-fall/twin.js";
import { spinTwin } from "../../experiments/spin-find-chip/twin.js";

const TWIN_REGISTRY: Record<string, TwinSpec> = {
  "pendulum-g": pendulumTwin,
  "free-fall": freeFallTwin,
  "spin-find-chip": spinTwin,
};

export function getTwinSpec(experimentId: string): TwinSpec | undefined {
  return TWIN_REGISTRY[experimentId];
}

export function listTwinExperimentIds(): string[] {
  return Object.keys(TWIN_REGISTRY);
}
