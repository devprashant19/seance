/**
 * Structured keyframe and physical reference definitions for all 9 Lab experiment demos.
 * Pure data + deterministic interpolation for 60fps SVG animations and unit testing.
 */

export interface DemoKeyframe {
  readonly step: number;
  readonly title: string;
  readonly caption: string;
  readonly tStart: number;
  readonly tEnd: number;
  readonly sensorHint: string;
}

export interface DemoReference {
  readonly id: string;
  readonly label: string;
  readonly valueHint: string;
}

export interface DemoSpec {
  readonly experimentId: string;
  readonly durationMs: number;
  readonly primaryChannel: string;
  readonly keyframes: readonly DemoKeyframe[];
  readonly references: readonly DemoReference[];
}

export interface DemoFrameState {
  readonly progress: number;
  readonly activeStepIndex: number;
  readonly activeKeyframe: DemoKeyframe;
  readonly phaseProgress: number;
}

export const DEMO_SPECS: Record<string, DemoSpec> = {
  "spin-find-chip": {
    experimentId: "spin-find-chip",
    durationMs: 6400,
    primaryChannel: "gyro + accelG",
    references: [
      { id: "center", label: "Spin axis (0, 0)", valueHint: "Phone geometric center" },
      { id: "offset", label: "Chip radius r", valueHint: "Offset from center (mm)" },
      { id: "centrifugal", label: "a_c = ω² · r", valueHint: "Outward radial acceleration" },
    ],
    keyframes: [
      { step: 1, title: "Place Flat", caption: "Lay phone screen-up at table center", tStart: 0.0, tEnd: 0.22, sensorHint: "gyro ≈ 0 rad/s" },
      { step: 2, title: "Spin Gently", caption: "Flick edge to spin smoothly in place", tStart: 0.22, tEnd: 0.48, sensorHint: "ω ramping up" },
      { step: 3, title: "Steady Spin", caption: "Centrifugal force pulls outward at chip", tStart: 0.48, tEnd: 0.78, sensorHint: "|a_c| ∝ ω² · r" },
      { step: 4, title: "Locate Chip", caption: "Oracle solves offset r from a_c vs ω²", tStart: 0.78, tEnd: 1.0, sensorHint: "r ± δr (mm)" },
    ],
  },
  "pendulum-g": {
    experimentId: "pendulum-g",
    durationMs: 6000,
    primaryChannel: "gyro",
    references: [
      { id: "pivot", label: "Fixed pivot", valueHint: "Top string anchor" },
      { id: "length", label: "Length L", valueHint: "Pivot to phone center (m)" },
      { id: "crossing", label: "Zero-crossing", valueHint: "Peak speed at bottom" },
    ],
    keyframes: [
      { step: 1, title: "Measure L", caption: "Measure pivot to phone center", tStart: 0.0, tEnd: 0.22, sensorHint: "L ± 0.005 m" },
      { step: 2, title: "Small Pull", caption: "Pull side ~10°–15° & press Begin", tStart: 0.22, tEnd: 0.42, sensorHint: "Hold steady" },
      { step: 3, title: "Swing Free", caption: "Release cleanly without twisting", tStart: 0.42, tEnd: 0.80, sensorHint: "Periodic ω(t)" },
      { step: 4, title: "Period → g", caption: "Median full period T yields g = 4π²L/T²", tStart: 0.80, tEnd: 1.0, sensorHint: "g ≈ 9.81 m/s²" },
    ],
  },
  "free-fall": {
    experimentId: "free-fall",
    durationMs: 5600,
    primaryChannel: "accelG",
    references: [
      { id: "height", label: "Drop height h", valueHint: "Phone bottom to cushion (m)" },
      { id: "weightless", label: "~0 g window", valueHint: "Free-fall duration Δt" },
      { id: "cushion", label: "Soft cushion", valueHint: "Impact peak marker" },
    ],
    keyframes: [
      { step: 1, title: "Set Cushion", caption: "Measure height h above soft cushion", tStart: 0.0, tEnd: 0.25, sensorHint: "|a| ≈ 9.81 m/s²" },
      { step: 2, title: "Hold Flat", caption: "Hold steady at height h & press Begin", tStart: 0.25, tEnd: 0.45, sensorHint: "Baseline 1 g" },
      { step: 3, title: "Drop Cleanly", caption: "Release without pushing — ~0 g in air", tStart: 0.45, tEnd: 0.72, sensorHint: "|a| < 2.0 m/s²" },
      { step: 4, title: "Impact & h", caption: "Cushion spike ends Δt → h = ½gΔt²", tStart: 0.72, tEnd: 1.0, sensorHint: "Impact spike" },
    ],
  },
  "singing-ruler": {
    experimentId: "singing-ruler",
    durationMs: 5600,
    primaryChannel: "audio.spectrum",
    references: [
      { id: "clamp", label: "Table clamp", valueHint: "Firmly held anchor" },
      { id: "overhang", label: "Overhang L", valueHint: "Free vibrating length (m)" },
      { id: "pitch", label: "Mode f₁", valueHint: "Fundamental ring peak (Hz)" },
    ],
    keyframes: [
      { step: 1, title: "Clamp Flat", caption: "Press ruler firmly onto table edge", tStart: 0.0, tEnd: 0.25, sensorHint: "Quiet room" },
      { step: 2, title: "Measure L", caption: "Measure overhang L & thickness h", tStart: 0.25, tEnd: 0.45, sensorHint: "Enter E params" },
      { step: 3, title: "Twang Tip", caption: "Pluck free end cleanly & let ring", tStart: 0.45, tEnd: 0.78, sensorHint: "Damped ring f₁" },
      { step: 4, title: "Stiffness E", caption: "FFT peak f₁ yields Young's modulus E", tStart: 0.78, tEnd: 1.0, sensorHint: "E (GPa)" },
    ],
  },
  "coupled-pendulums": {
    experimentId: "coupled-pendulums",
    durationMs: 7200,
    primaryChannel: "gyro",
    references: [
      { id: "cord", label: "Slack cord", valueHint: "Couples energy between bobs" },
      { id: "bob1", label: "Phone Bob", valueHint: "Records beat envelope" },
      { id: "beat", label: "Beat T_beat", valueHint: "Energy transfer cycle" },
    ],
    keyframes: [
      { step: 1, title: "Link Bobs", caption: "Hang 2 equal pendulums + slack cord", tStart: 0.0, tEnd: 0.22, sensorHint: "Equal L₁ = L₂" },
      { step: 2, title: "Pull One", caption: "Hold Bob 2 still; pull Bob 1 aside", tStart: 0.22, tEnd: 0.42, sensorHint: "Asymmetric start" },
      { step: 3, title: "Energy Tide", caption: "Swing transfers from Bob 1 → Bob 2", tStart: 0.42, tEnd: 0.78, sensorHint: "Beat modulation" },
      { step: 4, title: "Split Modes", caption: "Spectrum splits into f₁ & f₂", tStart: 0.78, tEnd: 1.0, sensorHint: "T_beat = 1/|f₂-f₁|" },
    ],
  },
  "board-modes": {
    experimentId: "board-modes",
    durationMs: 6000,
    primaryChannel: "accelG",
    references: [
      { id: "supports", label: "Support span", valueHint: "Foam / book rests" },
      { id: "tap", label: "Knuckle tap", valueHint: "Clean impulse away from node" },
      { id: "mode", label: "Bending mode", valueHint: "Resonant peak f₁ (Hz)" },
    ],
    keyframes: [
      { step: 1, title: "Bridge Plank", caption: "Rest plank on two supports", tStart: 0.0, tEnd: 0.22, sensorHint: "Measure span" },
      { step: 2, title: "Place Phone", caption: "Lay phone flat near middle", tStart: 0.22, tEnd: 0.42, sensorHint: "Baseline 1 g" },
      { step: 3, title: "Tap Firmly", caption: "Tap plank 3–4 times with knuckle", tStart: 0.42, tEnd: 0.75, sensorHint: "Ringing burst" },
      { step: 4, title: "Read Modes", caption: "Per-tap FFT finds resonant frequency", tStart: 0.75, tEnd: 1.0, sensorHint: "f₁ ± δf (Hz)" },
    ],
  },
  "gate-period": {
    experimentId: "gate-period",
    durationMs: 6000,
    primaryChannel: "camera.gate",
    references: [
      { id: "roi", label: "Gate 1 ROI", valueHint: "Bottom of swing path" },
      { id: "webcam", label: "Webcam FOV", valueHint: "Steady laptop camera" },
      { id: "period", label: "Full Period", valueHint: "Every 2nd entry (i → i+2)" },
    ],
    keyframes: [
      { step: 1, title: "Aim Camera", caption: "Hang pendulum in webcam view", tStart: 0.0, tEnd: 0.22, sensorHint: "30 fps stream" },
      { step: 2, title: "Place & Cal", caption: "Click bottom center; Calibrate empty", tStart: 0.22, tEnd: 0.45, sensorHint: "Baseline RGB" },
      { step: 3, title: "Swing Through", caption: "Bob crosses Gate 1 each half-swing", tStart: 0.45, tEnd: 0.80, sensorHint: "Crossings i, i+1, i+2" },
      { step: 4, title: "Full Period", caption: "Entry i → i+2 gives full period T", tStart: 0.80, tEnd: 1.0, sensorHint: "T ± σ_t (s)" },
    ],
  },
  "gate-speed": {
    experimentId: "gate-speed",
    durationMs: 5600,
    primaryChannel: "camera.gate",
    references: [
      { id: "gate1", label: "Gate 1", valueHint: "Start trigger box" },
      { id: "gate2", label: "Gate 2", valueHint: "Stop trigger box" },
      { id: "dist", label: "Distance d", valueHint: "Measured gap (m)" },
    ],
    keyframes: [
      { step: 1, title: "Two Gates", caption: "Click to place Gate 1 & Gate 2", tStart: 0.0, tEnd: 0.25, sensorHint: "2 ROI boxes" },
      { step: 2, title: "Measure d", caption: "Enter real gap d & Calibrate empty", tStart: 0.25, tEnd: 0.45, sensorHint: "d (m) set" },
      { step: 3, title: "Roll Object", caption: "Roll ball cleanly across both gates", tStart: 0.45, tEnd: 0.78, sensorHint: "t₁ → t₂ (Δt)" },
      { step: 4, title: "Speed v", caption: "v = d / Δt with timing uncertainty", tStart: 0.78, tEnd: 1.0, sensorHint: "v ± δv (m/s)" },
    ],
  },
  "gate-rpm": {
    experimentId: "gate-rpm",
    durationMs: 5600,
    primaryChannel: "camera.gate",
    references: [
      { id: "hub", label: "Rotor hub", valueHint: "Spinning fan / wheel" },
      { id: "roi", label: "Blade Gate", valueHint: "ROI over blade tip path" },
      { id: "nyquist", label: "Nyquist limit", valueHint: "Flags wagon-wheel aliasing" },
    ],
    keyframes: [
      { step: 1, title: "Aim & Place", caption: "Place Gate over blade sweep path", tStart: 0.0, tEnd: 0.24, sensorHint: "Fan stopped" },
      { step: 2, title: "Calibrate", caption: "Calibrate empty & enter blade count", tStart: 0.24, tEnd: 0.45, sensorHint: "N blades set" },
      { step: 3, title: "Spin Blades", caption: "Each blade cuts the optical gate", tStart: 0.45, tEnd: 0.78, sensorHint: "Pulse train" },
      { step: 4, title: "RPM & Alias", caption: "RPM = 60 · f / N (+ Nyquist check)", tStart: 0.78, tEnd: 1.0, sensorHint: "RPM ± δRPM" },
    ],
  },
};

export function getDemoFrameState(experimentId: string, rawProgress: number): DemoFrameState | null {
  const spec = DEMO_SPECS[experimentId];
  if (!spec || spec.keyframes.length === 0) return null;

  const progress = Math.max(0, Math.min(1, rawProgress));
  let activeIdx = spec.keyframes.findIndex(
    (kf) => progress >= kf.tStart && progress <= kf.tEnd,
  );
  if (activeIdx < 0) {
    activeIdx = progress >= 1 ? spec.keyframes.length - 1 : 0;
  }
  const activeKeyframe = spec.keyframes[activeIdx]!;
  const span = Math.max(1e-6, activeKeyframe.tEnd - activeKeyframe.tStart);
  const phaseProgress = Math.max(0, Math.min(1, (progress - activeKeyframe.tStart) / span));

  return {
    progress,
    activeStepIndex: activeIdx,
    activeKeyframe,
    phaseProgress,
  };
}
