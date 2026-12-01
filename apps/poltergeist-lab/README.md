# Poltergeist Lab (`apps/poltergeist-lab`)

Guided physics and engineering laboratory powered by smartphone sensors, laptop webcam/mic, or offline `.seance` replay traces.

## How it uses `seance-core`

- **Contracts & Units:** Every experiment is registered with `defineExperiment()` and uses branded `Quantity<U>` SI types (`packages/seance-core/src/units.ts`).
- **Transports:** Live phone sessions stream through `HostTransport` / `PhoneSpirit` (`seance-core/src/transports/phone-bridge/`); offline runs replay `.seance` v1 traces through `ReplaySpirit` (`seance-core/src/replay.ts`) using the exact same analysis pipeline.
- **DSP & Stats:** Period detection, resampling, FFT, biquad filtering, photogate edge timing, modal array skew bounds, and classroom inverse-variance consensus all come from `seance-core`.
- **Oracle:** `src/oracle/judge.ts` evaluates every result with z-scores, confidence checks, and a 20% relative-uncertainty ceiling (`"Too uncertain to judge"`).

## Motion Twin

`src/lab/twin/MotionTwin.tsx` renders a pure, deterministic physical reconstruction (`src/experiments/<id>/twin.ts`) beside `<LiveChart>` during both live recording and `.seance` replay, with a toggleable `"Model"` theory ghost:

- **Honest labeling & refusal:** Measured views are labelled `"Reconstructed from your <sensor>"` (or `"slowed ×N"` for high-frequency modes). When data is missing or no motion is detected (e.g. `"No spin detected"`), the twin stays still.
- **9/9 experiments supported:** `pendulum-g` (drift-removed `∫ω dt` + phase-aligned cosine ghost), `free-fall` (`|a| ≈ 0` window + impact flash + `g = 9.81` ghost), `spin-find-chip` (`∫ω_z dt` + `r = a_c/ω²` dot), optical gate trio (`gate-period`, `gate-rpm`, `gate-speed` at exact `camera.gate` timestamps), `board-modes`, `singing-ruler`, and `coupled-pendulums` (`√(A_max² − A(t)²)` partner model).
- **Accessibility:** Honors `prefers-reduced-motion` with a static trajectory summary and exposes an `aria-live="polite"` motion description.

## Run locally

```bash
# From repo root
pnpm --filter seance-core build
pnpm --filter seance-sonify build
pnpm dev:relay          # Terminal 1 (ws://localhost:4000)
pnpm -F poltergeist-lab dev  # Terminal 2 (http://localhost:5173)
```

For mobile testing over LAN HTTPS: `pnpm -F poltergeist-lab dev -- --mode phone`.
