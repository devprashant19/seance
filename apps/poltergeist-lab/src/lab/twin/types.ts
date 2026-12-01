export interface TwinSample {
  readonly t: number;
  readonly v: readonly number[];
}

export type TwinChannels = Record<string, readonly TwinSample[]>;

export type TwinKind =
  | "pendulum"
  | "free-fall"
  | "spin"
  | "gate-period"
  | "gate-rpm"
  | "gate-speed"
  | "board-modes"
  | "singing-ruler"
  | "coupled-pendulums";

export interface TwinPose {
  readonly tMs: number;
  readonly angleRad?: number;
  readonly heightM?: number;
  readonly dropProgress?: number;
  readonly impactFlash?: boolean;
  readonly accelMag?: number;
  readonly chipRadiusM?: number;
  readonly gateIndex?: number;
  readonly crossingActive?: boolean;
  readonly amplitude?: number;
  readonly partnerAmplitude?: number;
  readonly modePhaseRad?: number;
}

export interface TwinTrack {
  readonly kind: TwinKind;
  readonly sensorLabel: string;
  readonly hasMotion: boolean;
  readonly refusalReason?: string;
  readonly slowedFactor?: number;
  readonly summary: string;
  readonly durationMs: number;
  readonly frames: readonly TwinPose[];
  readonly events?: readonly number[];
  readonly meta?: Record<string, number | string | boolean>;
}

export interface TwinSpec {
  readonly id: string;
  readonly kind: TwinKind;
  readonly sensorLabel: string;
  reconstruct(channels: TwinChannels, inputs: Record<string, number>): TwinTrack;
  model(
    result: { readonly measured: number; readonly uncertainty?: number } | null,
    inputs: Record<string, number>,
    track?: TwinTrack,
  ): (tMs: number) => TwinPose;
}
