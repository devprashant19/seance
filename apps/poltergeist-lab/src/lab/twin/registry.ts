import type { TwinSpec } from "./types.js";
import { pendulumTwin } from "../../experiments/pendulum-g/twin.js";

const TWIN_REGISTRY: Record<string, TwinSpec> = {
  "pendulum-g": pendulumTwin,
};

export function getTwinSpec(experimentId: string): TwinSpec | undefined {
  return TWIN_REGISTRY[experimentId];
}

export function listTwinExperimentIds(): string[] {
  return Object.keys(TWIN_REGISTRY);
}
