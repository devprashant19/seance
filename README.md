# Séance: every phone is already a lab

> Turn any phone into a calibrated, uncertainty-aware physics instrument and spatial synth in five seconds—or replay real traces on a laptop with zero hardware.

[![CI](https://github.com/devprashant19/seance/actions/workflows/ci.yml/badge.svg)](https://github.com/devprashant19/seance/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

- **Run it:** locally with the Quickstart below, or deploy your own copy with [`docs/deploy.md`](docs/deploy.md) (Vercel + Railway)
- **Demo video:** linked on the Devpost submission
- **How Kiro built it:** [`docs/KIRO-WRITEUP.md`](docs/KIRO-WRITEUP.md)

## ⚡ Try it in 60 seconds

1. Open the live demo (or your local `http://localhost:5173`) on your laptop.
2. Scan the on-screen QR code with your phone's camera (or tap **Try Replay Mode** if you only have a laptop).
3. Tilt and shake your phone to possess the 3D ghost avatar in real time.
4. Open **Poltergeist Lab** (`/lab`) to run an experiment and get an honest Physics Oracle verdict, or open **Banshee Choir** (`/choir/`) to sing together with your phone's orientation and touch.

## 💀 Skeleton Crew Architecture

Built for **Kiroween 2026 (Skeleton Crew)** around **one shared core** and **two distinct applications**:

- **Shared Core — [`packages/seance-core`](packages/seance-core):** Branded `Quantity<U>` SI units, `Spirit` lifecycle contracts, WebSocket phone-bridge transport + NTP clock sync, DSP (FFT, biquad filters, zero-crossing, photogates, modal analysis), and `.seance` v1 trace recording/replay.
- **App 1 — [`apps/poltergeist-lab`](apps/poltergeist-lab):** Guided physics & engineering laboratory (`/lab`, `/hear`, `/bench`, `/array`, `/gate`, `/circle`, `/skeptic`, `/replay`) with uncertainty budgets, animated step-by-step demos, and an honest Physics Oracle.
- **App 2 — [`apps/banshee-choir`](apps/banshee-choir):** Multi-device spatial Web Audio synthesizer (`/choir/`) where each phone becomes a singing voice with scale snapping, formant filters, and a bar-quantized Ghost Looper.

---

## 🌟 Key Highlights

- **5-Second Zero-Install Setup**: Scan a QR code on your laptop screen. Your phone connects over `seance-relay` and streams calibrated IMU sensor data.
- **The Reality Loop**: Guided phone calibration rituals, device passports (`/bench`), and event-window extraction that turns real phone physical impacts into permanent regression tests.
- **Smoked-Drum Recorder**: An extremum-preserving `<canvas>` seismograph strip chart that tracks raw physical signals at 60 fps without masking micro-peaks or dropouts.
- **Spirit Array**: Synchronize 2 to 6 phones on a plank or coupled pendulum to measure modal resonance shapes, beat frequencies, and strict clock skew uncertainty bounds ($\Delta t_{skew} \ge \frac{1}{2}\min(RTT)$).
- **Apparition Gate**: A contactless optical photogate and stroboscopic tachometer running laptop-only with your webcam, flagging Nyquist aliasing.
- **Séance Circle (Classroom Mode)**: Team dot plots with error bars, inverse-variance weighted consensus ($1/\sigma^2$), and non-censored outlier detection ($|x - \text{med}| > 3\cdot\text{MAD}$).
- **Skeptic's Séance**: Environmental audit inspecting 1–20 Hz infrasound and rolling-shutter mains light flicker, guarded by `ClaimGuard`.
- **Ghost Ear (listen to your experiment)**: Run gravity, acoustic stiffness and rotational-dynamics experiments by ear: log-pitch sonification, tilt-to-scrub, haptics, and spoken results with expanded units ("9.81 plus or minus 0.04 metres per second squared"). Designed with blind and low-vision learners in mind; see [Accessibility](#-accessibility) for what is and isn't tested yet.
- **Motion Twin**: Side-by-side physical reconstruction (`"Reconstructed from your <sensor>"`) beside the live chart with a toggleable `"Model"` theory ghost and honest refusal states across all 9 experiments.

---

## 🏗️ Architecture

```mermaid
graph TD
    subgraph Hardware ["Input Spirits"]
        Phone["Smartphone (Motion / IMU)"]
        Webcam["Laptop Webcam (Apparition Gate)"]
        Mic["Microphone (Acoustic Spectrum)"]
        Replay["Recorded Traces (.seance)"]
    end

    subgraph Core ["packages/seance-core (The Skeleton)"]
        SpiritInterface["Spirit Contract (Units & Invariants)"]
        DSP["DSP Engines (Modal, FFT, Filters, Photogate)"]
        RealityLoop["Reality Loop (Passports, Events, Traces)"]
        CircleStats["Classroom Aggregation & Outliers"]
    end

    subgraph Relay ["packages/seance-relay"]
        WS["WebSocket Server (Clock Sync & Routing)"]
    end

    subgraph Output ["Output Spirits & Tools"]
        Sonify["seance-sonify (Log Pitch, Earcons, Speech)"]
        Avatars["seance-avatars (3D Avatars & Smoked Drum)"]
        MCP["seance-mcp (AI Agent Tools & Audits)"]
    end

    subgraph Apps ["Applications"]
        Lab["Poltergeist Lab (/lab, /hear, /bench, /array, /gate, /circle, /skeptic)"]
        Choir["Banshee Choir (Spatial Phone Chorus)"]
        Scaffold["create-seance-app (CLI Generator)"]
    end

    Phone --> WS --> SpiritInterface
    Webcam --> SpiritInterface
    Mic --> SpiritInterface
    Replay --> SpiritInterface
    SpiritInterface --> DSP --> RealityLoop --> CircleStats
    SpiritInterface --> Avatars
    SpiritInterface --> Sonify
    SpiritInterface --> MCP
    SpiritInterface --> Lab
    SpiritInterface --> Choir
```

---

## 📦 Monorepo Workspace

| Package / App | Description |
|---|---|
| [`packages/seance-core`](packages/seance-core) | Core skeleton: `Spirit` contracts, unit system, robust DSP, photogates, reality loop, passports, array sync, and classroom statistics. |
| [`packages/seance-sonify`](packages/seance-sonify) | Auditory display engine: continuous log-pitch mapping, acoustic earcons, speech synthesis, and scrub-by-tilt. |
| [`packages/seance-avatars`](packages/seance-avatars) | 3D/2D spiritual avatars, mood health monitoring, and the Smoked Drum seismograph. |
| [`packages/seance-relay`](packages/seance-relay) | Low-latency room server with sub-millisecond clock synchronization and role management. |
| [`packages/seance-mcp`](packages/seance-mcp) | Model Context Protocol server exposing real device traces, passports, and sonification audits to AI assistants. |
| [`packages/create-seance-app`](packages/create-seance-app) | Scaffolding CLI with starter templates (`lab`, `ghost-ear`, `array`). |
| [`apps/poltergeist-lab`](apps/poltergeist-lab) | The main scientific playground: Ghost Ear, WraithBench, Spirit Array, Apparition Gate, Circle, and Skeptic. |
| [`apps/banshee-choir`](apps/banshee-choir) | Multi-device interactive spatial sound synthesis experiment. |

---

## 🚀 Quickstart

### Prerequisites
- Node.js >= 18
- pnpm >= 8 (`corepack enable`)

### 1. Run Local Dev Server
```bash
# Clone and install dependencies
git clone https://github.com/devprashant19/seance.git
cd seance
pnpm install

# Build core packages
pnpm --filter seance-core build
pnpm --filter seance-sonify build
pnpm --filter seance-mcp build

# Start relay server (Terminal 1)
pnpm dev:relay

# Start Poltergeist Lab (Terminal 2)
pnpm -F poltergeist-lab dev
```

### 2. Connect Your Phone
1. Open `http://localhost:5173` on your laptop.
2. Scan the on-screen QR code with your phone camera, or open the link directly on your phone.
3. Tap **Begin Possession** on your phone to stream motion data.

### 3. Laptop-Only Path (No Phone Required!)
No phone available? You can explore every feature directly:
- **Apparition Gate** (`/gate`): Uses your laptop webcam as an optical photogate and tachometer.
- **The Singing Ruler** (`/lab/singing-ruler`): Uses your laptop microphone to measure Young's modulus.
- **Recorded Hauntings** (`/replay`): Replay real physical `.seance` traces collected from iPhones and Pixels.
- **Skeptic's Séance** (`/skeptic`): Inspect room lighting and environmental floor vibrations with ClaimGuard.

---

## 🧩 Adding a New Experiment in 4 Files

Séance makes adding new physics experiments declarative:

1. **`src/experiments/<id>/theory.ts`**: Pure physics equations and analytical derivations.
2. **`src/experiments/<id>/uncertainty.ts`**: Pure Gaussian error propagation formulas.
3. **`src/experiments/<id>/analysis.ts`**: Signal extraction algorithms returning measured quantities and error bounds.
4. **`src/experiments/<id>/index.ts`**: Declarative definition registering inputs, channels, and safety notes with `defineExperiment()`.

---

## ♿ Accessibility

**Ghost Ear** is designed so an experiment can be run without looking at the screen:
- **Audio for every phase**: readiness, start, peaks, impact and completion each have their own earcon and log-frequency pitch.
- **Tilt-to-scrub**: tilt the phone to move through the recording and hear its turning points.
- **Spoken results with uncertainty**: quantities are read out with expanded units, including "Too uncertain to judge" when the error bar is too wide.
- **Darkroom mode**: a high-contrast, pure-black theme.

**Tested:** the sonification and speech logic is covered by unit and property-based tests. The protocol for a study with blind and low-vision learners is in [`docs/studies/ghost-ear-study.md`](docs/studies/ghost-ear-study.md). We make no accessibility-outcome or certification claim.

---

## 🛡️ Ground Rules & Ethical Claims

1. **No Fake Numbers**: All benchmarks and numbers in documentation are real and measured. Anything we did not measure is left out rather than estimated.
2. **Units & Uncertainties**: Every physical quantity has an explicit SI unit and uncertainty bound ($x \pm \delta x$).
3. **Claim Guard**: Automated static and runtime validation blocks claims of supernatural detection, unverified accessibility certifications, and medical diagnostics.
4. **Pure Maths in Packages**: React components only render; all mathematical equations reside in pure, property-tested functions in `packages/`.

---

## 🔒 Security

- **Zero Client Secrets**: Static scans across `apps/` and `packages/` confirm no hardcoded API keys, tokens, or `eval()` / `dangerouslySetInnerHTML` usage.
- **Ephemeral Relay**: `seance-relay` enforces per-room rate limits, origin checks, and payload validation without persisting sensor data to disk.
- **Transport Security**: DeviceMotion and DeviceOrientation APIs require HTTPS (`window.isSecureContext`) in production; non-secure origins are caught and handled gracefully via `<SpiritTrouble />`.
- **Dependency Audit**: `pnpm audit --prod` reports 0 vulnerabilities in frontend apps (`poltergeist-lab`, `banshee-choir`) and 1 transitive advisory in `@modelcontextprotocol/sdk` -> `cross-spawn` (`GHSA-ghv9-86vm-4v8m`, Windows-only batch spawning, not reachable in browser/Linux runtime).

---

## 👥 Contributors & Acknowledgements

Created for **Kiroween 2026** (category: **Skeleton Crew**). Built with Vite, React, Vitest, Fast-Check, and the Model Context Protocol (MCP).
