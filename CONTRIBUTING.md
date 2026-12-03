# Contributing to Séance

Thank you for your interest in contributing to **Séance**! We welcome bug fixes, new physics experiments, accessibility improvements, and documentation updates.

## Getting Started

1. **Fork & Clone**:
   ```bash
   git clone https://github.com/devprashant19/seance.git
   cd seance
   pnpm install
   ```

2. **Build Core Packages**:
   ```bash
   pnpm build
   ```

3. **Run Dev Servers**:
   ```bash
   pnpm dev:phone
   ```

## Development Workflow

- **Typecheck**: `pnpm typecheck`
- **Tests**: `pnpm test`
- **Watch Tests**: `pnpm test:watch`

All pull requests must pass `pnpm typecheck`, `pnpm build`, and `pnpm test` before merging.

## Adding a New Experiment

Experiments in `apps/poltergeist-lab/src/experiments/<id>/` follow a 4-file structure:

1. `theory.ts` — Pure physics equations and analytical derivations.
2. `uncertainty.ts` — Gaussian error propagation formulas.
3. `analysis.ts` — Signal extraction returning measured quantities with SI units and uncertainty bounds.
4. `index.ts` — Declarative registration using `defineExperiment()`.

## Ground Rules

- **No Fake Numbers**: Only report real, measured benchmarks and sensor values.
- **Units & Uncertainties**: Every physical quantity must include explicit SI units and uncertainty bounds ($x \pm \delta x$).
- **Pure Math in Packages**: Keep mathematical and DSP logic in `packages/seance-core` and `packages/seance-sonify`, separate from React UI components.
- **Conventional Commits**: Use clear conventional commit messages (e.g., `feat(lab): ...`, `fix(core): ...`, `docs: ...`).

## Code of Conduct

Please note that this project is released with a [Contributor Covenant Code of Conduct](CODE_OF_CONDUCT.md). By participating in this project you agree to abide by its terms.

