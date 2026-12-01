# Design Document — Motion Twin

## Architecture

- **Pure Reconstruction (`src/experiments/<id>/twin.ts`):** Each experiment exports a `TwinSpec` implementing `reconstruct(channels, inputs) -> TwinTrack` and `model(result, inputs) -> (tMs) => TwinPose`. Functions are pure, deterministic, and use `seance-core` `Quantity` / SI units where applicable.
- **Registry (`src/lab/twin/registry.ts`):** Maps each experiment ID to its `TwinSpec`.
- **Renderer (`src/lab/twin/MotionTwin.tsx` + `src/lab/twin/views/*`):** Renders the SVG twin view, `"Reconstructed from your <sensor>"` badge, toggleable `"Model"` ghost overlay, `"slowed ×N"` badge when applicable, and `aria-live="polite"` summary. Honors `prefers-reduced-motion` by showing a static trajectory plot + text summary.
- **Runner Integration (`src/lab/ExperimentRunner.tsx`):** Placed beside `<LiveChart>` in a responsive two-column grid (`minmax(min(100%, 280px), 1fr)`) during `RECORDING` and also visible in `RESULT` / replay so judges can inspect the full reconstructed twin and toggle the theory ghost.

## Correctness Properties

| ID | Property | Requirement |
|---|---|---|
| P-TWIN-1 | Pendulum: synthetic `ω` with noise + constant bias recovers `θ` amplitude within 5% and drift stays bounded over 30 s | 2.1 |
| P-TWIN-2 | Free fall: synthetic drop of height `h` gives landing time `√(2h/g)` within ±1 sample | 3.1 |
| P-TWIN-3 | Spin: constant `ω` with `a_c = ω²r` recovers `r` within tolerance; still/empty trace never produces motion or radius | 3.2, 1.2 |
| P-TWIN-4 | Gate trio: reconstructed crossings equal input `camera.gate` event timestamps exactly | 4.1 |
| P-TWIN-5 | Determinism: identical `(channels, inputs)` yield deep-equal tracks for every twin | 1.4 |
| P-TWIN-6 | Render & reduced-motion: `MotionTwin` renders for every experiment ID in the registry and switches to static fallback under `prefers-reduced-motion` | 6.1, 6.2 |
| P-TWIN-7 | Replay: every bundled trace in `public/traces/` produces a non-empty track for its experiment | 1.1 |
