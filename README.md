# Séance

Turn any phone into a unit-checked physics instrument and a multiplayer ghost choir with one QR scan—or replay recorded traces on a laptop with no phone at all.

[![CI](https://github.com/devprashant19/seance/actions/workflows/ci.yml/badge.svg)](https://github.com/devprashant19/seance/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

**Start here:** [Try it live](https://seance-kiro.vercel.app) · [Demo video (2:31)](https://youtu.be/wdTlGj5SruA) · [How Kiro built it](docs/KIRO-WRITEUP.md) · [dev.to post](https://dev.to/dev_prashant_08f09e5e8c7b/my-phone-physics-lab-lied-to-me-so-i-made-kiro-keep-it-honest-359a) · [Hashnode post](https://kiro-hackathon.hashnode.dev/my-phone-physics-lab-lied-to-me-so-i-made-kiro-keep-it-honest) · [X thread](https://x.com/devprashant19/status/2128557763722989826) · [LinkedIn](https://lnkd.in/p/gM4DF84v)

Built for **Kiroween 2026** (Skeleton Crew category).

---

## The problem

Most schools have no physics lab, yet almost every student carries an accelerometer, gyroscope, microphone, and camera. Existing sensor apps dump raw CSV numbers with no SI unit checks, no error propagation, and no refusal when the data is junk.

In an earlier build of Séance, running the spin experiment with **no spin at all** made the verdict say `Newton approves · Error 0.00 %`—zero divided by zero, marked as a pass. Later, a shaky hand-held pendulum run gave `15 ± 6 m/s²` and still passed because `9.81` sat inside a ±40% error bar.

Séance fixes both at the architecture level: every sensor stream enters as a typed `Quantity<U>` with explicit SI units and uncertainty, and the Oracle refuses to pass any run with missing motion, missing reference values, or relative uncertainty above **20%**.

---

## Skeleton Crew: one core, two apps

The workspace separates a single sensor and physics core from two distinct applications:

- **`packages/seance-core` (the skeleton):** Branded `Quantity<U>` SI units, `Spirit` contracts, WebSocket phone-bridge transport with NTP clock sync, DSP (FFT, biquad filters, zero-crossing, photogates, modal analysis), and `.seance` v1 trace recording/replay.
- **`apps/poltergeist-lab` (body one):** Nine guided physics and engineering experiments (`/lab`, `/hear`, `/bench`, `/array`, `/gate`, `/circle`, `/skeptic`, `/replay`) with live **Motion Twin** physical reconstructions (`"Reconstructed from your <sensor>"` vs toggleable `"Model"`), uncertainty budgets, and the Physics Oracle.
- **`apps/banshee-choir` (body two):** A multiplayer spatial Web Audio instrument (`/choir/`) where each phone becomes a singing 3D ghost with scale snapping, 8 instruments, an 8-key sing pad, shake-for-tremolo, and a bar-quantized Ghost Looper.

Both apps share `seance-core` and `seance-relay`, while caring about opposite things: the lab needs microsecond timing and error bars; the choir needs low latency.

---

## Live deployment (Vercel + AWS)

You can open the deployed app from any laptop and join from any phone on cellular or Wi-Fi—no local install required:

| Component | Host | Endpoint / Details |
| :--- | :--- | :--- |
| **Frontend** (`/` and `/choir/`) | **Vercel** | [https://seance-kiro.vercel.app](https://seance-kiro.vercel.app) — single-origin static build (`node scripts/build-web.mjs`) with `/choir/*` rewrites and `Permissions-Policy` headers for motion, mic, and camera |
| **WebSocket Relay** (`seance-relay`) | **AWS** (`us-east-1`) | **`wss://d2o4gc0z53p6sc.cloudfront.net`** — EC2 `t3.micro` running `seance-relay` (`systemd` on port `4000`) behind Nginx (`port 80`) and CloudFront TLS (`redirect-to-https`, `CachingDisabled`, `AllViewer`) |
| **Relay Health Check** | **AWS CloudFront** | [`https://d2o4gc0z53p6sc.cloudfront.net/healthz`](https://d2o4gc0z53p6sc.cloudfront.net/healthz) — returns `200 OK` with `{"status":"ok","rooms":N}` |

**Why CloudFront in front of EC2:** iOS Safari and Android Chrome block `DeviceMotionEvent` and `ws://` connections from `https://` pages unless the WebSocket endpoint is also `wss://` with a valid certificate. Terminating TLS in CloudFront on `d2o4gc0z53p6sc.cloudfront.net` lets the Vercel HTTPS frontend connect over `wss://` with zero custom domain setup.

To deploy your own copy, see [`docs/deploy.md`](docs/deploy.md) (set `VITE_RELAY_URL` to your `wss://` relay host).

---

## Try it in 60 seconds

1. Open **[https://seance-kiro.vercel.app](https://seance-kiro.vercel.app)** on a laptop (or `http://localhost:5173` locally).
2. Scan the QR code on `/session` with your phone's camera, enter a name, and tap **Begin Possession** to stream motion data to the 3D ghost.
3. Open **Poltergeist Lab** (`/lab`) to run an experiment, or **Banshee Choir** (`/choir/`) to sing together with your phone or laptop keyboard (`A`–`K` + `Space`).

No phone handy? Use **Replay Mode** (`/replay`) for 5 bundled traces, **Apparition Gate** (`/gate`) with your webcam, or **The Singing Ruler** (`/lab/singing-ruler`) with your laptop microphone.

---

## Run it locally

### Prerequisites

- Node.js `>= 18`
- pnpm `>= 8` (`corepack enable`)

### Local development

```bash
git clone https://github.com/devprashant19/seance.git
cd seance
pnpm install

pnpm --filter seance-core build
pnpm --filter seance-sonify build
pnpm --filter seance-mcp build

# Terminal 1: WebSocket relay on :4000
pnpm dev:relay

# Terminal 2: Poltergeist Lab on :5173
pnpm dev:lab

# Optional Terminal 3: Banshee Choir on :5174/choir/
pnpm dev:choir
```

Or run the relay, lab, and choir together for phone testing:

```bash
pnpm dev:phone
```

---

## Architecture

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

    subgraph Relay ["packages/seance-relay (AWS EC2 + CloudFront)"]
        WS["WebSocket Server (Clock Sync & Routing)"]
    end

    subgraph Output ["Output Spirits & Tools"]
        Sonify["seance-sonify (Log Pitch, Earcons, Speech)"]
        Avatars["seance-avatars (3D Avatars & Smoked Drum)"]
        MCP["seance-mcp (14 Kiro MCP Tools)"]
    end

    subgraph Apps ["Applications (Vercel)"]
        Lab["Poltergeist Lab (/lab, /hear, /bench, /array, /gate, /circle, /skeptic)"]
        Choir["Banshee Choir (/choir/)"]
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

## Workspace packages

| Package / App | Role |
| :--- | :--- |
| [`packages/seance-core`](packages/seance-core) | Core skeleton: `Spirit` contracts, branded `Quantity<U>` units, DSP, photogates, reality loop, passports, array sync, and classroom statistics. |
| [`packages/seance-sonify`](packages/seance-sonify) | Auditory display engine: log-pitch mapping, earcons, speech synthesis with expanded units, and tilt-to-scrub. |
| [`packages/seance-avatars`](packages/seance-avatars) | Three.js / SVG ghost avatars, mood state machine, and Smoked Drum seismograph canvas. |
| [`packages/seance-relay`](packages/seance-relay) | Room WebSocket relay with clock synchronization, rate limiting, and `/healthz`. |
| [`packages/seance-mcp`](packages/seance-mcp) | 14-tool Model Context Protocol server (`list_spirits`, `read_stream`, `record_trace`, `run_experiment`, etc.) used by Kiro agents and hooks. |
| [`packages/create-seance-app`](packages/create-seance-app) | Scaffolding CLI with `lab`, `ghost-ear`, and `array` starter templates. |
| [`apps/poltergeist-lab`](apps/poltergeist-lab) | Physics lab UI, 9 experiments with Motion Twin, Ghost Ear (`/hear`), Replay (`/replay`), and ClaimGuard (`/skeptic`). |
| [`apps/banshee-choir`](apps/banshee-choir) | Multiplayer spatial Web Audio choir (`/choir/`) with phone sing pad and Ghost Looper. |

---

## Adding a new experiment

Each experiment in `apps/poltergeist-lab/src/experiments/<id>/` is split into pure math modules and a declarative definition:

1. `theory.ts` — analytical physics equations.
2. `uncertainty.ts` — Gaussian error propagation.
3. `analysis.ts` — signal extraction returning `Quantity<U>` measurements and error bounds.
4. `twin.ts` — pure deterministic Motion Twin frame reconstruction from sensor samples.
5. `index.ts` — registration via `defineExperiment()`.

---

## What is verified, and what is not

**Verified:**
- **Typecheck & test suite:** `pnpm typecheck` and `pnpm test` (`vitest run`) cover unit tests, `fast-check` property-based tests (no pass on missing data or >20% relative uncertainty, clock-skew bounds, weighted-mean bounds, Nyquist aliasing), and trace-replay regressions. See [`docs/KIRO-WRITEUP.md`](docs/KIRO-WRITEUP.md) for Kiro hook, agent, and MCP verification details.
- **Live deployment:** Verified `https://seance-kiro.vercel.app` (`/`, `/session`, `/lab`, `/replay`, `/hear`, `/choir/`, `/join.html`) in headless Chromium with zero console/page errors, `https://d2o4gc0z53p6sc.cloudfront.net/healthz` returning `200 OK`, and live `wss://` room creation + peer join over CloudFront.

**Not verified (limits to know):**
- **No real-phone accuracy study:** Experiment accuracy numbers are verified against simulated sensor traces and individual spot recordings (such as a 40 cm phone drop recorded via MCP), not a multi-device controlled study.
- **No user-tested accessibility study:** **Ghost Ear** (`/hear`) sonification and speech logic are covered by unit and property tests, and a study protocol is in [`docs/studies/ghost-ear-study.md`](docs/studies/ghost-ear-study.md), but we make no WCAG compliance or accessibility-outcome claim.
- **Relay origin policy:** The AWS relay runs with `ALLOWED_ORIGINS` unset unless configured on the EC2 host; lock `ALLOWED_ORIGINS` before using it in a shared production environment.

---

## Accessibility

**Ghost Ear** (`/hear`) is built so an experiment can be run without looking at the screen:
- Audio earcons and log-frequency pitch mapping for readiness, start, peaks, impact, and completion.
- Tilt-to-scrub through recorded peaks.
- Spoken results with expanded units (for example, `"9.81 plus or minus 0.04 metres per second squared"`) and `"Too uncertain to judge"` when the error bar exceeds 20%.
- Darkroom high-contrast theme.

---

## License

MIT — see [`LICENSE`](LICENSE) (and [`SECURITY.md`](SECURITY.md) for reporting vulnerabilities).
