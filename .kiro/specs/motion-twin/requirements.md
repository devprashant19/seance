# Requirements Document — Motion Twin

## Introduction

Motion Twin renders a real-time and post-run physical reconstruction beside `<LiveChart>` in `apps/poltergeist-lab/src/lab/ExperimentRunner.tsx` during both live recording and `.seance` replay. Every animation is reconstructed deterministically from that experiment's own sensor channels, paired with an optional faint **Model** (theory) overlay.

---

## Requirements

### Requirement 1 — Honest Reconstruction & Refusal States

**User Story:** As a student or judge, I want the Motion Twin to animate only what the sensor data actually supports, so that I am never misled by fake motion.

#### Acceptance Criteria

1. THE SYSTEM SHALL label every measured twin `"Reconstructed from your <sensor>"` and every theoretical overlay `"Model"`.
2. WHEN no data or no detected physical motion exists for an experiment, THE SYSTEM SHALL keep the twin still and display the experiment's own refusal message (e.g., `"No spin detected"`).
3. WHERE an animation is slowed down for visibility (e.g. high-frequency modes), THE SYSTEM SHALL display `"slowed ×N"`.
4. THE SYSTEM SHALL keep all reconstruction and model functions pure and deterministic in `apps/poltergeist-lab/src/experiments/<id>/twin.ts` (same inputs and channels produce the exact same track).

---

### Requirement 2 — Pendulum Gravity (`pendulum-g`)

**User Story:** As a student, I want to see the reconstructed pendulum swing and compare it to the ideal cosine model.

#### Acceptance Criteria

1. THE SYSTEM SHALL compute `θ(t) = ∫ω dt` along the dominant gyro axis (reusing `dominantAxis` from `pendulum-g/analysis.ts`) with drift removed via a rolling mean / high-pass filter (~0.05 Hz).
2. THE SYSTEM SHALL render the pendulum at the input string length with a bob arc trail and an angle-over-time curve.
3. WHERE the theory ghost is enabled, THE SYSTEM SHALL render `θ₀ · cos(2πt/T + φ)` using the fitted period `T` and amplitude `θ₀`, phase-aligned at the first zero-crossing.

---

### Requirement 3 — Free Fall (`free-fall`) & Spin (`spin-find-chip`)

#### Acceptance Criteria

1. FOR `free-fall`, THE SYSTEM SHALL reconstruct the drop window where `|a| ≈ 0` (reusing the existing free-fall detection), animate the drop over that window with an impact flash, shade the window on an `|a|` trace, and overlay the ideal `g = 9.81 m/s²` ghost.
2. FOR `spin-find-chip`, THE SYSTEM SHALL integrate `θ(t) = ∫ω_z dt` for a top-down spinning phone, plot the recovered chip radius `r = a_c / ω²` on the phone outline, and remain still with `"No spin detected"` when no spin is present.

---

### Requirement 4 — Optical Gate Trio (`gate-period`, `gate-rpm`, `gate-speed`)

#### Acceptance Criteria

1. FOR `gate-period`, `gate-rpm`, and `gate-speed`, THE SYSTEM SHALL animate only at the real `camera.gate` event timestamps (pendulum through beam / spoked disk / object between two gates) with ideal-timing ticks as the `"Model"` overlay.

---

### Requirement 5 — Mode Shapes & Coupled Pendulums (`board-modes`, `singing-ruler`, `coupled-pendulums`)

#### Acceptance Criteria

1. FOR `board-modes` and `singing-ruler`, THE SYSTEM SHALL render mode-shape animations at the measured peak frequencies labelled `"slowed ×N"` with theory frequency ratios as faint ticks.
2. FOR `coupled-pendulums`, THE SYSTEM SHALL render the measured pendulum alongside a partner pendulum labelled `"Model"` with amplitude `√(A_max² − A(t)²)`.

---

### Requirement 6 — Accessibility & Layout

#### Acceptance Criteria

1. WHEN `prefers-reduced-motion: reduce` is active, THE SYSTEM SHALL render a static trajectory plot and a text summary instead of continuous animation.
2. THE SYSTEM SHALL expose an `aria-live="polite"` one-line description of the reconstructed motion.
3. THE SYSTEM SHALL render side-by-side with `<LiveChart>` on desktop and stack cleanly on mobile, using the app's existing CSS variables, in both live and replay modes.
