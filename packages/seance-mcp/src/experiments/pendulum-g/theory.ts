// Copied verbatim from apps/poltergeist-lab/src/experiments/pendulum-g/theory.ts so the MCP runs the same
// analysis as the Lab. packages/seance-mcp/test/run-experiment.test.ts fails if the two drift apart.
const TWO_PI = 2 * Math.PI;

/** T = 2π√(L/g). Simple pendulum, small-angle approximation (θ₀ ≲ 20°). Halliday §15-5. */
export function period(L: number, g: number): number {
  return TWO_PI * Math.sqrt(L / g);
}

/** g = 4π²L/T². Inverse of the small-angle period formula. */
export function gFromPeriod(L: number, T: number): number {
  return (4 * Math.PI ** 2 * L) / (T ** 2);
}

/**
 * Finite-amplitude correction factor: T_actual = T_SHO × (1 + θ₀²/16).
 * Series expansion of the exact elliptic integral, valid for θ₀ ≲ 45°. Landau & Lifshitz, Mechanics §28.
 */
export function finiteAmplitudeCorrection(theta0Rad: number): number {
  return 1 + (1 / 16) * theta0Rad ** 2;
}

/**
 * Effective pendulum length accounting for the phone's finite height h rotating about its centre.
 * L_eff = L + h²/(12L). Moment-of-inertia correction for a thin uniform rod of length h; valid for h ≪ L.
 */
export function effectiveLength(L: number, hPhone: number): number {
  return L + (1 / 12) * (hPhone ** 2 / L);
}

/**
 * Corrected g from measured period T, amplitude θ₀, string length L and phone height h.
 * Applies effectiveLength and finiteAmplitudeCorrection before inverting the period formula.
 * Valid range: θ₀ ≲ 45°, h ≪ L, rigid string.
 */
export function correctedG(
  L: number,
  T: number,
  theta0Rad: number,
  hPhone: number,
): number {
  const Leff = effectiveLength(L, hPhone);
  const Tcorr = T / finiteAmplitudeCorrection(theta0Rad);
  return gFromPeriod(Leff, Tcorr);
}
