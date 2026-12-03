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

Most schools have no physics lab, yet almost every student carries an accelerometer, gyroscope, microphone, and camera. Existing sensor apps dump raw CSV numbers with no SI unit checks, no error propagation, and no refusal when the data is junk.

In an earlier build of Séance, running the spin experiment with **no spin at all** made the verdict say `Newton approves · Error 0.00 %`—zero divided by zero, marked as a pass. Later, a shaky hand-held pendulum run gave `15 ± 6 m/s²` and still passed because `9.81` sat inside a ±40% error bar.

Séance fixes both at the architecture level: **every sensor stream enters as a typed `Quantity<U>` with explicit SI units and uncertainty, and the Oracle refuses to pass any run with missing motion, missing reference values, or relative uncertainty above 20%.** It is a teaching instrument and multiplayer synth, not a certified metrology lab.

**Start here:** [Try it live](https://seance-kiro.vercel.app) · [Demo video (2:31)](https://youtu.be/wdTlGj5SruA) · [Screenshots](#what-it-looks-like) · [Run it](#run-it-locally) · [Prove it](#prove-it-rather-than-read-about-it) · [AWS + Vercel](#live-deployment-vercel--aws) · [How Kiro built it](docs/KIRO-WRITEUP.md) · [dev.to](https://dev.to/dev_prashant_08f09e5e8c7b/my-phone-physics-lab-lied-to-me-so-i-made-kiro-keep-it-honest-359a) · [Hashnode](https://kiro-hackathon.hashnode.dev/my-phone-physics-lab-lied-to-me-so-i-made-kiro-keep-it-honest) · [Medium](https://medium.com/@puneetjnv28/my-phone-physics-lab-lied-to-me-so-i-made-kiro-keep-it-honest-865baa26fa82) · [X](https://x.com/devprashant19/status/2128557763722989826) · [LinkedIn](https://lnkd.in/p/gM4DF84v)

Built for **Kiroween 2026** (Skeleton Crew category).

---

## Demo Video

[![Watch the Séance Demo](https://img.youtube.com/vi/wdTlGj5SruA/maxresdefault.jpg)](https://youtu.be/wdTlGj5SruA)

---

## What it looks like

All screenshots below are real Playwright captures of the running app (source in [`docs/blog/src/capture-app.mjs`](docs/blog/src/capture-app.mjs) and [`docs/blog/src/cards.html`](docs/blog/src/cards.html)). Replay captures use the bundled synthetic demo traces and are marked as such.

| | |
| :--- | :--- |
| ![Home page showing the Séance hero and interactive 3D ghost avatar](docs/blog/images/ui-home.png) | ![Séance QR pairing lobby with 4-letter room code and live 3D ghost](docs/blog/images/ui-session.png) |
| **Home and 3D ghost avatar.** Entry point to live phone pairing or offline Replay Mode; the 3D ghost mirrors live phone tilt and shake. | **QR pairing lobby (`/session`).** Scanning the QR opens a 3.38 kB web page on any phone over `wss://` with zero app install. |
| ![Pendulum Motion Twin beside the live gyroscope chart during replay](docs/blog/images/ui-pendulum-twin.png) | ![Physics Oracle verdict card showing 9.92 plus or minus 0.08 metres per second squared](docs/blog/images/ui-verdict.png) |
| **Motion Twin (`ui-pendulum-twin.png`).** Reconstructs the pendulum swing from gyroscope samples beside a toggleable `Model` overlay (replay of a bundled synthetic demo trace). | **Physics Oracle verdict.** Reports `9.92 ± 0.08 m/s²`, z-score, and uncertainty budget instead of hiding error bars (replay of a bundled synthetic demo trace). |
| ![Spin and Find the Chip result locating the IMU 4.1 cm from spin centre](docs/blog/images/ui-spin-result.png) | ![Banshee Choir stage with QR join card, scale controls, and singing 3D ghost](docs/blog/images/ui-choir-stage.png) |
| **Spin and Find the Chip.** Locates the phone's IMU chip `4.1 cm` from spin centre with Motion Twin `r = 4.09 cm` (replay of a bundled synthetic demo trace). | **Banshee Choir (`/choir/`).** Body two on the same `seance-core` skeleton: every phone becomes a singing 3D ghost alongside the laptop keyboard. |
| ![Ghost Ear audio-first lab interface with keyboard shortcuts and speech rate control](docs/blog/images/ui-ghost-ear.png) | ![One-page Skeleton Crew architecture diagram showing phone, relay, seance-core, MCP server, and both apps](docs/blog/images/skeleton-crew-architecture.png) |
| **Ghost Ear (`/hear`).** Audio-first, keyboard-driven experiment runner with expanded spoken units and darkroom mode. | **Skeleton Crew architecture.** Rendered from [`docs/blog/src/cards.html`](docs/blog/src/cards.html): one core (`seance-core`) feeding both `poltergeist-lab` and `banshee-choir`. |

---

## Skeleton Crew: one core, two apps

The workspace separates a single sensor and physics core from two distinct applications:

- **`packages/seance-core` (the skeleton):** Branded `Quantity<U>` SI units, `Spirit` contracts, WebSocket phone-bridge transport with NTP clock sync, DSP (FFT, biquad filters, zero-crossing, photogates, modal analysis), and `.seance` v1 trace recording/replay.
- **`apps/poltergeist-lab` (body one):** Nine guided physics and engineering experiments (`/lab`, `/hear`, `/bench`, `/array`, `/gate`, `/circle`, `/skeptic`, `/replay`) with live **Motion Twin** physical reconstructions (`"Reconstructed from your <sensor>"` vs toggleable `"Model"`), uncertainty budgets, and the Physics Oracle.
- **`apps/banshee-choir` (body two):** A multiplayer spatial Web Audio instrument (`/choir/`) where each phone becomes a singing 3D ghost with scale snapping, 8 instruments, an 8-key sing pad, shake-for-tremolo, and a bar-quantized Ghost Looper.

Both apps share `seance-core` and `seance-relay`, while optimizing for opposite constraints: the lab needs microsecond timing and error bars; the choir needs low latency.

---

## Live deployment (Vercel + AWS)

Open the deployed app from any laptop and join from any phone on cellular or Wi-Fi—no local install required:

| Component | Host | Endpoint / Details |
| :--- | :--- | :--- |
| **Frontend** (`/` and `/choir/`) | **Vercel** | [https://seance-kiro.vercel.app](https://seance-kiro.vercel.app) — single-origin static build (`node scripts/build-web.mjs`) with `/choir/*` rewrites and `Permissions-Policy` headers for motion, mic, and camera |
| **WebSocket Relay** (`seance-relay`) | **AWS** (`us-east-1`) | **`wss://d2o4gc0z53p6sc.cloudfront.net`** — EC2 `t3.micro` running `seance-relay` (`systemd` on port `4000`) behind Nginx (`port 80`) and CloudFront TLS (`redirect-to-https`, `CachingDisabled`, `AllViewer`) |
| **Relay Health Check** | **AWS CloudFront** | [`https://d2o4gc0z53p6sc.cloudfront.net/healthz`](https://d2o4gc0z53p6sc.cloudfront.net/healthz) — returns `200 OK` with `{"status":"ok","rooms":N}` |

To deploy your own copy, see [`docs/deploy.md`](docs/deploy.md) (set `VITE_RELAY_URL` to your `wss://` relay host).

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

## Prove it rather than read about it

Run the typechecker and full Vitest suite (unit tests, `fast-check` property-based tests, and trace-replay regressions):

```bash
pnpm typecheck
pnpm test
```

Latest run on `main`:

```text
 Test Files  66 passed (66)
      Tests  431 passed (431)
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

## Design decisions worth explaining

- **Branded `Quantity<U>` at every module boundary.** Bare numbers caused unit mix-ups early on, so `packages/seance-core/src/units.ts` forces explicit SI units; the cost is wrapper conversions at UI edges.
- **Refuse passes above 20% relative uncertainty.** A 15 ± 6 m/s² hand-held pendulum technically enclosed 9.81 m/s² and passed; capping passes at `σ / |value| ≤ 0.20` prevents false confidence, at the cost of rejecting noisy hand-held swings.
- **CloudFront TLS in front of EC2 `seance-relay`.** iOS Safari and Android Chrome block `DeviceMotionEvent` and `ws://` on `https://` pages unless the WebSocket endpoint is also `wss://` with a valid certificate; CloudFront (`d2o4gc0z53p6sc.cloudfront.net`) provides `wss://` termination without buying a custom domain.
- **Pure math in `packages/`, rendering in `apps/`.** Keeps physics equations, error propagation, and Motion Twin reconstruction deterministic and property-testable in Node without a browser.

---

## What is verified, and what is not

**Verified:**
- **Typecheck & test suite:** `pnpm typecheck` and `pnpm test` (`66` files, `431` tests) pass on `main`, covering unit tests, `fast-check` property-based tests, and trace-replay regressions. See [`docs/KIRO-WRITEUP.md`](docs/KIRO-WRITEUP.md) for Kiro hook, agent, and MCP verification details.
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
