# Poltergeist Lab (`apps/poltergeist-lab`)

Guided physics and engineering laboratory powered by smartphone sensors, laptop webcam/mic, or offline `.seance` replay traces.

## How it uses `seance-core`

- **Contracts & Units:** Every experiment is registered with `defineExperiment()` and uses branded `Quantity<U>` SI types (`packages/seance-core/src/units.ts`).
- **Transports:** Live phone sessions stream through `HostTransport` / `PhoneSpirit` (`seance-core/src/transports/phone-bridge/`); offline runs replay `.seance` v1 traces through `ReplaySpirit` (`seance-core/src/replay.ts`) using the exact same analysis pipeline.
- **DSP & Stats:** Period detection, resampling, FFT, biquad filtering, photogate edge timing, modal array skew bounds, and classroom inverse-variance consensus all come from `seance-core`.
- **Oracle:** `src/oracle/judge.ts` evaluates every result with z-scores, confidence checks, and a 20% relative-uncertainty ceiling (`"Too uncertain to judge"`).

## Run locally

```bash
# From repo root
pnpm --filter seance-core build
pnpm --filter seance-sonify build
pnpm dev:relay          # Terminal 1 (ws://localhost:4000)
pnpm -F poltergeist-lab dev  # Terminal 2 (http://localhost:5173)
```

For mobile testing over LAN HTTPS: `pnpm -F poltergeist-lab dev -- --mode phone`.
