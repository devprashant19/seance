# Ghost Ear Accessibility Study Summary

## Scope
This is a study protocol. It reports no participant results. The protocol, acoustic tasks and evaluation criteria are in `docs/studies/ghost-ear-study.md`, written for consented research sessions with blind and low-vision learners.

## Protocol Summary
- **Document**: `docs/studies/ghost-ear-study.md`
- **Focus**: Quantitative comparison of measurement comprehension by ear vs visual readouts.
- **Target Cohort**: Blind and low-vision physics learners, plus blindfolded sighted control participants.
- **Planned Tasks**:
  1. Turning point detection during pendulum oscillation.
  2. Free-fall release and impact landmark identification via log-frequency pitch sweep.
  3. Reading quantitative measurements and physical uncertainties via speech synthesis with expanded units.

## Intended Multi-Modal Capabilities (Implemented in Code)
- **Acoustic Earcons**: Log-frequency pitch sweep indicating motion dynamics and zero-crossings.
- **Scrub-by-Tilt**: Tilt-based navigation through recorded event windows without visual cues.
- **Darkroom Mode**: High-contrast pure black/white theme reducing screen glare for photophobic users.
- **Haptic Multi-Modal**: Android `navigator.vibrate` providing confirmatory tactile feedback with graceful auditory fallback on iOS Safari.
