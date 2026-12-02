// Copied verbatim from apps/poltergeist-lab/src/experiments/free-fall/theory.ts so the MCP runs the same
// analysis as the Lab. packages/seance-mcp/test/run-experiment.test.ts fails if the two drift apart.
const G_STANDARD = 9.81;

export function heightFromFallTime(t: number, g = G_STANDARD): number {
  return 0.5 * g * t ** 2;
}

export function fallTimeFromHeight(h: number, g = G_STANDARD): number {
  return Math.sqrt((2 * h) / g);
}
