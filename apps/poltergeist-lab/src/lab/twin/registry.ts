import type { TwinSpec } from "./types.js";
import { pendulumTwin } from "../../experiments/pendulum-g/twin.js";
import { freeFallTwin } from "../../experiments/free-fall/twin.js";
import { spinTwin } from "../../experiments/spin-find-chip/twin.js";
import { gatePeriodTwin } from "../../experiments/gate-period/twin.js";
import { gateRpmTwin } from "../../experiments/gate-rpm/twin.js";
import { gateSpeedTwin } from "../../experiments/gate-speed/twin.js";
import { boardModesTwin } from "../../experiments/board-modes/twin.js";
import { singingRulerTwin } from "../../experiments/singing-ruler/twin.js";
import { coupledPendulumsTwin } from "../../experiments/coupled-pendulums/twin.js";

const TWIN_REGISTRY: Record<string, TwinSpec> = {
  "pendulum-g": pendulumTwin,
  "free-fall": freeFallTwin,
  "spin-find-chip": spinTwin,
  "gate-period": gatePeriodTwin,
  "gate-rpm": gateRpmTwin,
  "gate-speed": gateSpeedTwin,
  "board-modes": boardModesTwin,
  "singing-ruler": singingRulerTwin,
  "coupled-pendulums": coupledPendulumsTwin,
};

export function getTwinSpec(experimentId: string): TwinSpec | undefined {
  return TWIN_REGISTRY[experimentId];
}

export function listTwinExperimentIds(): string[] {
  return Object.keys(TWIN_REGISTRY);
}
