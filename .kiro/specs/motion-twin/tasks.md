# Implementation Plan — Motion Twin

- [x] 1. Shared contract, renderer shell, and `pendulum-g`
  - [x] 1.1 Create `apps/poltergeist-lab/src/lab/twin/types.ts` (`TwinSpec`, `TwinTrack`, `TwinPose`, `TwinSensorLabel`)
  - [x] 1.2 Export `dominantAxis` from `experiments/pendulum-g/analysis.ts` and implement `experiments/pendulum-g/twin.ts` (drift-removed `∫ω dt`, phase-aligned `θ₀·cos(2πt/T + φ)` ghost)
  - [x] 1.3 Build `PendulumView.tsx` (input string length, bob arc trail, angle-over-time curve) and `MotionTwin.tsx` (reduced-motion static fallback, `aria-live`, Model toggle)
  - [x] 1.4 Wire `MotionTwin` beside `<LiveChart>` in `ExperimentRunner.tsx`
  - [x] 1.5 Add `pendulum-g` PBT (`P-TWIN-1`) and `MotionTwin` render/determinism tests

- [ ] 2. `free-fall` and `spin-find-chip`
  - [ ] 2.1 Implement `experiments/free-fall/twin.ts` (reusing `|a| ≈ 0` window detection, impact flash, `g = 9.81` ghost) and `FreeFallView.tsx`
  - [ ] 2.2 Implement `experiments/spin-find-chip/twin.ts` (`∫ω_z dt`, `r = a_c / ω²`, `"No spin detected"` refusal) and `SpinView.tsx`
  - [ ] 2.3 Add `free-fall` (`P-TWIN-2`) and `spin-find-chip` (`P-TWIN-3`) PBTs

- [ ] 3. Optical gate trio (`gate-period`, `gate-rpm`, `gate-speed`)
  - [ ] 3.1 Implement `experiments/gate-period/twin.ts` (beam crossings at exact `camera.gate` timestamps)
  - [ ] 3.2 Implement `experiments/gate-rpm/twin.ts` (spoked disk ticks at exact `camera.gate` timestamps)
  - [ ] 3.3 Implement `experiments/gate-speed/twin.ts` (two-gate passage at exact `camera.gate` timestamps)
  - [ ] 3.4 Build `GateView.tsx` and add gate timestamp exactness tests (`P-TWIN-4`)

- [ ] 4. Mode shapes & coupled pendulums (`board-modes`, `singing-ruler`, `coupled-pendulums`)
  - [ ] 4.1 Implement `experiments/board-modes/twin.ts` (mode shape at peak frequency, `slowed ×N`, theory ratio ticks)
  - [ ] 4.2 Implement `experiments/singing-ruler/twin.ts` (cantilever mode shape at peak frequency, `slowed ×N`, theory ratio ticks)
  - [ ] 4.3 Implement `experiments/coupled-pendulums/twin.ts` (measured pendulum + partner `"Model"` with `√(A_max² − A(t)²)`)
  - [ ] 4.4 Build `ModeShapeView.tsx` and `CoupledView.tsx`, plus bundled-trace replay & full-registry tests (`P-TWIN-5`, `P-TWIN-6`, `P-TWIN-7`)
