<p align="center">
  <img src="docs/assets/banner.svg" alt="Séance: The phone lab you can see, hear, and trust." width="100%" />
</p>

<p align="center">
  <a href="https://github.com/devprashant19/seance/actions/workflows/ci.yml"><img src="https://github.com/devprashant19/seance/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/License-MIT-green.svg" alt="License: MIT" />
  <img src="https://img.shields.io/badge/TypeScript-7.x-blue.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/pnpm-10.20-orange.svg" alt="pnpm" />
  <img src="https://img.shields.io/badge/Tests-66%20files%20%7C%20428%20passed-brightgreen.svg" alt="Tests: 66 files | 428 passed" />
</p>

> **Every smartphone already carries a 6-axis IMU, microphone, and camera — yet physics classrooms still lack calibrated, accessible lab instruments.**  
> **Séance** turns any phone browser into a 60–200 Hz measurement peripheral paired with a laptop display in five seconds, propagating real SI uncertainties and supporting offline replay, webcam photogates, and auditory-first experimentation.

---

## Why Séance Exists

1. **Hardware scarcity**: Dedicated classroom sensor carts cost hundreds of dollars per bench; students studying remotely have none.
2. **Raw-dump sensor apps**: Existing phone sensor apps display raw `x/y/z` numbers without timestamp resampling, low-pass filtering, or Gaussian uncertainty propagation.
3. **Visual-only interfaces**: Blind and low-vision students are routinely excluded from experimental physics labs because graphs and readouts have no auditory equivalent.

**The Central Idea:** Treat the phone as a stateless, zero-install sensor stream (`join.html`, **1.98 kB gzip JS**) and keep all signal processing, branded SI units, and uncertainty math inside a pure, property-tested core (`seance-core`). That same skeleton powers **Poltergeist Lab** (physics), **Banshee Choir** (spectral motion synthesis), and **Ghost Ear** (auditory-first lab).

---

## Demo Video

[![Watch the Séance Demo](https://img.youtube.com/vi/wdTlGj5SruA/maxresdefault.jpg)](https://youtu.be/wdTlGj5SruA)

[Watch the demo on YouTube](https://youtu.be/wdTlGj5SruA)

---

## Visual Walkthrough

Every screenshot below was captured directly from the running local Vite servers at `1440×900`:

### 1. Product Landing & 5-Second QR Pairing

| Product Homepage (`/`) | Live Summoning Circle (`/session`) |
|---|---|
| ![Poltergeist Lab Homepage](docs/assets/screenshots/poltergeist-lab-landing.png) | ![Poltergeist Lab Session](docs/assets/screenshots/poltergeist-lab-session.png) |
| Introduces the platform and routes directly to live sessions, experiments, or offline replay. | Connects to `seance-relay`, issues a 4-character room code + `hostToken`, and renders a scannable QR code for `join.html`. |

### 2. Physics Experimentation & Offline Replay

| Experiment Library (`/lab`) | Offline Replay Mode (`/replay`) |
|---|---|
| ![Poltergeist Lab Experiments](docs/assets/screenshots/poltergeist-lab-experiments.png) | ![Poltergeist Lab Replay Mode](docs/assets/screenshots/poltergeist-lab-replay.png) |
| Houses `spin-find-chip`, `pendulum-g`, `free-fall`, `singing-ruler`, and multi-phone array experiments. | Replays bundled `.seance` traces recorded from real iPhone and Android devices — zero phone required. |

### 3. Accessibility, Contactless Optics, Classroom Consensus & Audio Synthesis

| Ghost Ear (`/hear`) | Apparition Gate (`/gate`) |
|---|---|
| ![Ghost Ear Accessible Lab](docs/assets/screenshots/ghost-ear-lab.png) | ![Apparition Gate Photogate](docs/assets/screenshots/apparition-gate.png) |
| Auditory-first lab using log-pitch sonification, earcons, tilt-to-scrub, and spoken SI uncertainties. | Contactless laptop-webcam optical photogate & tachometer with Nyquist aliasing detection. |

| Séance Circle (`/circle`) | Banshee Choir (`/choir/`) |
|---|---|
| ![Séance Circle Classroom Mode](docs/assets/screenshots/seance-circle.png) | ![Banshee Choir Stage](docs/assets/screenshots/banshee-choir-stage.png) |
| Aggregates classroom runs with inverse-variance weighting ($1/\sigma^2$) and MAD outlier detection. | Zero-sample Web Audio dual-formant vocal synthesizer and 4-track bar-clock quantized Ghost Looper. |

---

## System Architecture

```mermaid
flowchart TD
    subgraph Inputs ["Input Spirits"]
        Phone["Smartphone (join.html / DeviceMotion)"]
        Webcam["Laptop Webcam (Apparition Gate)"]
        Mic["Microphone (Acoustic Spectrum)"]
        Replay["Bundled Traces (.seance)"]
    end

    subgraph Core ["packages/seance-core"]
        Spirit["Spirit Contract & Branded SI Units"]
        DSP["DSP Engines (FFT, Biquad, Photogate, Modal)"]
        Reality["Reality Loop (Passports & Traces)"]
        Circle["Circle Stats & ClaimGuard"]
    end

    subgraph Relay ["packages/seance-relay"]
        WS["WebSocket Room Server (Clock Sync & Limits)"]
    end

    subgraph Outputs ["Output Spirits & Tooling"]
        Avatars["seance-avatars (3D/2D & Smoked Drum)"]
        Sonify["seance-sonify (Log Pitch, Earcons, Speech)"]
        MCP["seance-mcp (Stdio MCP Server)"]
    end

    subgraph Apps ["Applications"]
        Lab["Poltergeist Lab"]
        Choir["Banshee Choir"]
        CLI["create-seance-app"]
    end

    Phone --> WS --> Spirit
    Webcam --> Spirit
    Mic --> Spirit
    Replay --> Spirit
    Spirit --> DSP --> Reality --> Circle
    Spirit --> Avatars
    Spirit --> Sonify
    Spirit --> MCP
    Spirit --> Lab
    Spirit --> Choir
```

### `Spirit` Transport State Machine

Every input transport (`phone-bridge`, `replay`, `local`, `camera`) implements the `Spirit` contract in `packages/seance-core/src/base-spirit.ts`:

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> connecting: connect()
    connecting --> ready: welcome / loaded
    ready --> streaming: start()
    streaming --> paused: pause() / visibility hidden
    paused --> streaming: resume()
    connecting --> error: timeout / permission denied
    streaming --> error: relay dropped
    error --> connecting: reconnect()
```

---

## Core Engineering Workflows

### 1. Phone-to-Host Pairing & Clock Synchronization

```mermaid
sequenceDiagram
    participant Host as Laptop (Host)
    participant Relay as seance-relay (:4000)
    participant Phone as Phone (join.html)

    Host->>Relay: hello (role: host)
    Relay-->>Host: welcome (roomCode, hostToken)
    Phone->>Relay: hello (role: peer, roomCode)
    Relay-->>Phone: welcome
    Relay-->>Host: peer-joined
    Phone->>Relay: sync-ping (t0)
    Relay-->>Phone: sync-pong (t0, t1)
    loop Every 50ms
        Phone->>Relay: sensor batch (gyro, accel, orientation)
        Relay->>Host: forwarded batch
    end
```

1. **Single-Gesture Permissions**: On iOS Safari, `DeviceMotionEvent.requestPermission()` must be called synchronously inside a user tap. `join.html` binds this to the **Begin the séance** button and acquires a Screen Wake Lock.
2. **Failure Recovery**: Missing HTTPS (`!window.isSecureContext`), denied permissions, or unreachable relays render `<SpiritTrouble />` (`packages/seance-avatars`) with plain-language recovery steps and a one-click fallback to **Replay Mode**.

### 2. Physics Analysis, Filtering & Deliverables

1. **Resampling & DSP**: Irregular browser timestamps are resampled to a uniform grid (`seance-core/src/dsp/resample.ts`) before FFT, zero-crossing detection, or rotating-frame least squares (`spin-find-chip`).
2. **Exorcism Slider**: Applies a zero-phase forward-backward 2nd-order Butterworth low-pass filter for visual inspection while keeping `analyze()` independent on a fixed calibrated cutoff.
3. **Ask the Spirit & Haunted Notebook**: `explain.ts` evaluates deterministic rules over `HealthReport` and uncertainty budgets offline; `NotebookView.tsx` formats `Measured` values to uncertainty significant figures and exports print-ready PDF (`@media print`) and CSV.

---

## Engineering Decisions & Trade-offs

| Decision | Problem | Chosen Approach | Trade-off |
|---|---|---|---|
| **Standalone `join.html` entry** | Mobile join route needed `≤ 50 kB` gzip JS; React + React Router exceeded budget. | Dedicated Vite multi-page entry (`join.html` + `src/join-standalone.ts`) with zero framework overhead (**1.98 kB gzip JS**). | Slight UI duplication with the React `/join/:code` fallback route. |
| **Pure math in `packages/`** | Mixing physics math with React state makes unit/property testing brittle. | `seance-core` holds all DSP, units, and uncertainty math; UI only renders. | Requires building `seance-core` before running downstream Vite/test commands. |
| **Deterministic `Ask the Spirit`** | External LLM calls add latency, API key risk, and offline failure modes. | Rule-based diagnostic engine (`explain.ts`) evaluating `HealthReport` and uncertainty budgets offline. | Explanations are bounded to defined rules rather than open-ended prose. |
| **Ephemeral `seance-relay`** | Storing student sensor data introduces privacy and storage overhead. | In-memory rooms with token-bucket rate limiting and zero disk persistence. | Room state is lost if the relay process restarts (mitigated by `hostToken` resume). |

---

## Verification & Engineering Transparency

| Category | What Was Checked | Result |
|---|---|---|
| **Tested Automatically** | `pnpm typecheck` across all 9 TypeScript workspace projects | **0 errors** |
| **Tested Automatically** | `pnpm test` (Vitest unit, contract, and `fast-check` property-based suites) | **66 test files \| 428 tests passed (0 failures)** |
| **Tested Automatically** | `pnpm build` (Core TypeScript builds + Vite production bundles) | **Clean build** (`join.html`: 1.98 kB gzip JS) |
| **Demonstrated Locally** | Live Vite dev servers (`:5173`, `:5174`) + `seance-relay` (`:4000`) + 8 headless Chrome screenshots | **Verified** (`docs/assets/screenshots/`) |
| **Measured in Docs** | Real-phone stream rate & local relay latency (`docs/perf.md`, `docs/sensor-reality.md`) | **59.99 Hz, 0 dropouts**; **3.3 ms median** local relay |
| **Not Yet Verified** | Formal blind/low-vision user study for Ghost Ear (`docs/studies/ghost-ear-study.md`) | **Study Pending** (protocol documented, no participant trials claimed) |

---

## Monorepo Workspace

| Package / App | Responsibility |
|---|---|
| [`apps/poltergeist-lab`](apps/poltergeist-lab) | Physics experimentation app (`/`, `/session`, `/lab`, `/replay`, `/hear`, `/bench`, `/array`, `/gate`, `/circle`, `/skeptic`). |
| [`apps/banshee-choir`](apps/banshee-choir) | Multi-phone spectral vocal synthesizer and quantized Ghost Looper (`/choir/`). |
| [`packages/seance-core`](packages/seance-core) | Core SDK: `Spirit` state machine, branded SI units, DSP toolkit, photogates, passports, and transports. |
| [`packages/seance-avatars`](packages/seance-avatars) | Three.js 3D Poltergeist, 2D reduced-motion SVG, mood badges, `<SpiritTrouble />`, and Smoked-Drum chart. |
| [`packages/seance-relay`](packages/seance-relay) | WebSocket room server with token-bucket rate limiting, origin checks, and host-resume tokens. |
| [`packages/seance-sonify`](packages/seance-sonify) | Auditory display engine for Ghost Ear: log-pitch mapping, earcons, speech synthesis, and tilt-scrubbing. |
| [`packages/seance-mcp`](packages/seance-mcp) | Stdio Model Context Protocol server exposing trace stats, experiment runners, and sonification audits. |
| [`packages/create-seance-app`](packages/create-seance-app) | CLI scaffolder (`pnpm create seance-app <dir>`) with starter templates and `.kiro/` hooks. |

---

## Quickstart

### Prerequisites
- **Node.js** >= 18
- **pnpm** >= 8 (`corepack enable`)

### Install, Build & Run
```bash
git clone https://github.com/devprashant19/seance.git
cd seance
pnpm install
pnpm build
pnpm dev:phone
```

Or start each service individually:
```bash
pnpm dev:relay   # WebSocket relay on ws://localhost:4000
pnpm dev:lab     # Poltergeist Lab on http://localhost:5173
pnpm dev:choir   # Banshee Choir on http://localhost:5174/choir/
```

---

## Security & Ethical Claims

- **Zero Client Secrets**: Static scans across `apps/` and `packages/` found 0 hardcoded API keys, tokens, `eval()`, or `dangerouslySetInnerHTML`.
- **Transport Security**: `DeviceMotion` / `DeviceOrientation` require HTTPS (`window.isSecureContext`) in production; non-secure origins are handled via `<SpiritTrouble />`.
- **Claim Guard**: Automated static/runtime checks block pseudoscientific claims, unverified accessibility certifications, and medical diagnostics.
- **Vulnerability Reporting**: See [`SECURITY.md`](SECURITY.md).

---

## Limitations & Future Work

- **Ghost Ear Accessibility Study**: Marked `Study Pending` — empirical user study protocol is documented in [`docs/studies/ghost-ear-study.md`](docs/studies/ghost-ear-study.md), with formal participant evaluation pending.
- **npm Publishing**: `create-seance-app` currently targets local/monorepo workspace links rather than published npm packages.
- **Dependency Advisory**: `pnpm audit --prod` reports 0 vulnerabilities in frontend apps and 1 transitive advisory in `packages/seance-mcp` (`@modelcontextprotocol/sdk` -> `cross-spawn`, Windows batch-file spawning).

---

## Contributing & License

- **Contributing**: See [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
- **License**: Released under the [MIT License](LICENSE).
