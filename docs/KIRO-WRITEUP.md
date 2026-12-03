# How Kiro Built Séance

Séance (`packages/seance-core`, `apps/poltergeist-lab`, `apps/banshee-choir`) was built for **Kiroween 2026** (Skeleton Crew category) using Kiro's spec-driven workflow, custom agents, hooks, steering rules, property-based testing, and a custom 14-tool MCP server.

- **Live demo:** [https://seance-kiro.vercel.app](https://seance-kiro.vercel.app) (frontend on Vercel; `seance-relay` on AWS EC2 + CloudFront `wss://d2o4gc0z53p6sc.cloudfront.net`)
- **Demo video (2:31):** [https://youtu.be/wdTlGj5SruA](https://youtu.be/wdTlGj5SruA)
- **Blog posts:** [dev.to](https://dev.to/dev_prashant_08f09e5e8c7b/my-phone-physics-lab-lied-to-me-so-i-made-kiro-keep-it-honest-359a) · [Hashnode](https://kiro-hackathon.hashnode.dev/my-phone-physics-lab-lied-to-me-so-i-made-kiro-keep-it-honest) · [Medium](https://medium.com/@puneetjnv28/my-phone-physics-lab-lied-to-me-so-i-made-kiro-keep-it-honest-865baa26fa82)
- **X thread:** [https://x.com/devprashant19/status/2128557763722989826](https://x.com/devprashant19/status/2128557763722989826)
- **LinkedIn:** [https://lnkd.in/p/gM4DF84v](https://lnkd.in/p/gM4DF84v)


---

## 1. Kiro IDE / CLI / Web / Crew

The repo's commit journal (`docs/kiro-journal.md`) explicitly records **Kiro IDE** as the active surface for configuration audits (`K0`), spec-vs-code audits (`K1`), bundle splitting (`K5`), CI verification, the `U0`–`U9` accessibility/experiment expansion, and the `UPGRADE-LIVE` E2E pass. Historical phases `P1`–`P7` are marked `not recorded` in the journal to avoid guessing.

What the repo configuration prepares for each surface:
- **Kiro IDE:** Primary interactive workspace using `.kiro/specs/` (45 spec documents), `.kiro/hooks/` (9 hooks triggered on `PostFileSave`, `PostToolUse`, and `PromptSubmit`), and `.kiro/settings/mcp.json`.
- **Kiro CLI (`kiro-cli`):** `.kiro/agents/exorcist.json` explicitly targets headless execution (`"Runs well headless in kiro-cli"`) with `--offline` MCP fixtures for running property-based and replay regression tests without a live phone.
- **Kiro Web / Crew:** No separate Web or Crew session logs are recorded in `docs/kiro-journal.md`; `.kiro/agents/` provides four specialized personas designed for parallel or delegated roles.

---

## 2. Custom Agents (`.kiro/agents/*.json`)

Four domain-specific agents live in `.kiro/agents/` with prompts in `.kiro/agent-prompts/`:

1. **`physicist`** (`physicist.json` / `physicist.md`): Reviews experiment theory, SI units, and uncertainty propagation; refuses unitless physics and inspects real `.seance` traces via `@seance` before blaming hardware or code.
2. **`medium`** (`medium.json` / `medium.md`): Builds and debugs `seance-core` transports, `seance-relay`, NTP clock sync, and connection health using live device streams via `@seance`, `@context7`, and `@playwright`.
3. **`necromancer`** (`necromancer.json` / `necromancer.md`): Owns Three.js/SVG ghost avatars, mood state machines, theming, and accessibility, enforcing that every spooky visual encodes real signal health with a plain-language explanation.
4. **`exorcist`** (`exorcist.json` / `exorcist.md`): Hunts flaky tests and writes `fast-check` property-based tests, trace-replay regressions, and `Spirit` contract tests (`tools: ["read", "write", "shell", "@seance"]`).

```json
{
  "name": "physicist",
  "prompt": "file://../agent-prompts/physicist.md",
  "mcpServers": {
    "seance": {
      "command": "node",
      "args": ["packages/seance-mcp/dist/index.js"]
    }
  },
  "resources": [
    "file://.kiro/steering/physics.md",
    "file://.kiro/steering/units.md",
    "file://.kiro/steering/testing.md"
  ]
}
```

**Concrete impact:** During `K0` (`docs/kiro-journal.md`), cleaning up duplicate `.md` agent definitions into `.kiro/agent-prompts/` and wiring `resources` directly to `units.md` and `physics.md` ensured every physics or test edit started with the project's strict SI-unit and uncertainty rules loaded in context.

---

## 3. Agent Hooks (`.kiro/hooks/`)

All **9 hooks** in `.kiro/hooks/` automate quality gates without manual reminders:

| Hook | Trigger & Matcher | Action | What it caught / saved |
|---|---|---|---|
| **H4** (`h4-physics-guard.json`) | `PostFileSave` on `seance-core/src/signal` or `poltergeist-lab/src/experiments/**/*.ts` | **H4a (command):** type-check units + run `fast-check` property tests. **H4b (agent):** review `theory\|analysis\|uncertainty.ts` for missing units/uncertainty/method. | Prevented unitless math and unverified formula edits from landing silently; splits cheap deterministic checks from credit-using agent review. |
| **H2** (`h2-haunting-to-test.json`) | `PostToolUse` on `@seance/record_trace` (plus `H2b` on `PostFileSave` in `fixtures/traces/`) | Generates `apps/poltergeist-lab/test/traces/<id>.replay.test.ts` that replays the trace through `seance-core` and asserts `|value - expected| <= tolerance`. | Eliminated hand-writing boilerplate regression tests whenever a real phone trace is captured. |
| **H1** (`h1-summon-experiment.json`) | `PostFileSave` on `.kiro/specs/experiments/<id>/requirements.md` | Scaffolds or diffs `apps/poltergeist-lab/src/experiments/<id>/` (`index.ts`, `theory.ts`, `analysis.ts`, `uncertainty.ts`, `notebook.md`, `Card.tsx`, `theory.property.test.ts`). | Scaffolded `free-fall` from its spec (`poltergeist-lab/tasks.md` 5.2) and kept spec `**Property:**` lines synced with tests. |
| **H3** (`h3-spirit-contract.json`) | `PostFileSave` on `packages/seance-core/src/transports/**/*.ts` | Runs `Spirit` contract, mock replay, and reconnection tests in `seance-core`. | Caught transport state-machine regressions immediately on save during Phase 2–3. |
| **H5** (`h5-public-api-guard.json`) | `PostFileSave` on `packages/seance-core/src/index.ts` | Typechecks all downstream workspace packages. | Prevented breaking public exports across `poltergeist-lab`, `banshee-choir`, and `seance-mcp`. |
| **H6** (`h6-mood-docs-sync.json`) | `PostFileSave` on `packages/seance-avatars/src/moods/**/*.ts` | Verifies mood thresholds and copy match documentation. | Kept spooky/plain mood tables aligned with avatar code. |
| **H7** (`h7-trace-schema-check.json`) | `PostFileSave` on `fixtures/traces/*.seance` | Validates saved traces with `validateTrace` from `seance-core` (monotonic timestamps, finite numbers). | Caught malformed or non-monotonic fixture traces at save time. |
| **H8** (`h8-a11y-sweep.json`) | `PostFileSave` on `apps/*/src/**/*.tsx` | Runs `node scripts/a11y-sweep.mjs` for missing ARIA labels and keyboard patterns. | Lightweight continuous accessibility check on every component edit. |
| **H9** (`h9-writeup-log.json`) | `PromptSubmit` (`journal: ...`) | Runs `node scripts/kiro/journal-hook.mjs` to inject the `docs/kiro-journal.md` template. | Zero-cost (`command`) prompt hook that kept evidence logging consistent. |

---

### Evidence run (2 Dec 2026, inside Kiro IDE, with a real phone)

Screenshots are in [`docs/evidence/kiro/`](evidence/kiro/).

1. **The MCP reads a live phone.**
   - `list_spirits` found phone `p1` ("Jejrk") with channels `accelG, accel, gyro, orientation, control.touch`.
   - `read_stream` returned about 180 accelerometer samples in 3 s (about 60 Hz) while the phone was tilted.
   - Screenshot: [`mcp-live-phone.png`](evidence/kiro/mcp-live-phone.png).
2. **H4 on save.** Saving `pendulum-g/analysis.ts` and `pendulum-g/theory.ts` ran **H4a** (unit type-check + property tests) and **H4b** (the physics review).
   - H4b returned "Physics guard: FAIL". It listed bare `number` parameters in exported signatures that should be `Quantity<U>`, and missing formula sources.
   - It applied only the non-breaking fix: cited source and validity comments, now in `theory.ts`.
   - It refused the API-breaking refactor (changing exported signatures to `Quantity<U>`), as its prompt requires; that change would touch every caller.
   - Screenshots: [`h4-firing.png`](evidence/kiro/h4-firing.png), [`h4b-review.png`](evidence/kiro/h4b-review.png).
3. **H2 turns a real recording into a test, and catches a real bug.**
   - `record_trace` recorded a real 40 cm phone drop. H2 (PostToolUse) asked for an `expected` block; H2b (PostFileSave) and H7 (schema check) then generated and validated a replay test.
   - The first run **failed: 61.46 m instead of 0.40 m.** The cause was `record_trace` itself: it saved gravity-free `accel` data under the id `accelG` and used a row-major layout. Nobody loosened the tolerance or edited the trace.
   - After the tool was fixed, the second drop's generated test **passed: h = 0.43 m against 0.40 ± 0.05 m.** The trace: 4 channels, 60 Hz, jitter CV 12 %, 0 dropouts.
   - Files: `fixtures/traces/trace-mx5qbt2h-8e91ic.seance` and `apps/poltergeist-lab/test/traces/trace-mx5qbt2h-8e91ic.replay.test.ts`.
   - The failed first run is kept in [`evidence/kiro/first-drop-run/`](evidence/kiro/first-drop-run/).
   - Screenshots: [`h2-mcp-record.png`](evidence/kiro/h2-mcp-record.png), [`h2-run2-record.png`](evidence/kiro/h2-run2-record.png), [`h2-run2-test.png`](evidence/kiro/h2-run2-test.png), [`trace-check.png`](evidence/kiro/trace-check.png).
4. **The live session exposed two more real bugs.**
   - The relay never forwarded phone data to observers, so `read_stream`/`record_trace` could not receive it. This was fixed in the session, and the relay now also tells a late observer which phones are already in the room.
   - The agents' MCP config pointed at relay port 8787 instead of 4000.

---

## 4. Spec-Driven Development

`.kiro/specs/` contains **45 specification files** across 21 spec folders:
- **Core & app specs:** `seance-core`, `phone-bridge`, `avatars-and-moods`, `poltergeist-lab`, `banshee-choir`, `seance-mcp` (each with `requirements.md`, `design.md`, `tasks.md`).
- **Experiment specs:** `pendulum-g`, `free-fall`, `singing-ruler`, `spin-find-chip` (`requirements.md` with metadata tables and `**Property:**` lines).
- **Upgrade specs:** `u0-repair-and-foundations` through `u9-polish-evidence` (`requirements.md` + `tasks.md`).

**Worked example (`pendulum-g` + `poltergeist-lab` Oracle):**
1. **Requirements:** `.kiro/specs/experiments/pendulum-g/requirements.md` specifies inputs (`d`, `a`, `b`), PCA + zero-crossing period detection (R3), finite-amplitude and physical-pendulum corrections (R4), variance-share uncertainty (R5), and data-quality diagnostics (R6). When a real hand-held pendulum run produced `g = 15 ± 6 m/s²` (`z <= 1` only because `σ = 6` was 40% of `15`), we updated `pendulum-g/requirements.md` and `poltergeist-lab/requirements.md` (R5.3) first to require an `uncertain` ("Too uncertain to judge") tier whenever `σ / |value| > 20%`.
2. **Design:** `poltergeist-lab/design.md` documents the 20% threshold rationale (requiring `SNR >= 5` so huge error bars cannot masquerade as passes) and registers property **P-LAB-7**.
3. **Tasks & Implementation:** `poltergeist-lab/tasks.md` tracks tasks `4.8` and `4.9`, implemented in `apps/poltergeist-lab/src/oracle/judge.ts`, `OraclePanel.tsx`, and `oracle.property.test.ts`.

**Spec-driven vs. vibe coding (`docs/vibe-vs-spec.md`):** `docs/vibe-vs-spec.md` sets up the side-by-side comparison template between a vibe-coded feature (*Leaderboard of the Damned*) and a spec-driven Phase 5 feature; the owner's raw timing/LOC table in `docs/vibe-vs-spec.md` is left unpopulated, so no invented metrics are reported here. Qualitatively, the spec-first flow prevented the "0.00% error" and "±40% pass" bugs from recurring by tying requirements directly to `fc.assert` properties.

---

## 5. Steering Docs (`.kiro/steering/`)

Ten steering files in `.kiro/steering/` govern every generated file: `audio.md`, `avatars.md`, `physics.md`, `product.md`, `structure.md`, `tech.md`, `testing.md`, `transports.md`, `units.md`, and `writeup-journal.md`.

**The strategy that mattered most:** `.kiro/steering/units.md` forbids raw unitless numbers in physics formulas and mandates branded `Quantity<U>` types from `packages/seance-core/src/units.ts`:

```ts
export type Quantity<U extends Unit> = number & { readonly __unit: U };

export function q<U extends Unit>(value: number, _unit: U): Quantity<U> {
  return value as Quantity<U>;
}
```

Pairing `units.md` with `physics.md` (every result needs `value ± uncertainty`, method, assumptions, and never a `0 vs 0` or self-referential pass) and hook H4 meant the TypeScript compiler caught unit mismatches before tests even ran.

---

## 6. MCP (`seance` Server & `.kiro/settings/mcp.json`)

`packages/seance-mcp/src/tools/` implements **14 MCP tools** (plus `index.ts`):
`list_spirits`, `read_stream`, `record_trace`, `trace_stats`, `run_experiment`, `compare_traces`, `sensor_passport`, `check_sync_skew`, `compare_device_profiles`, `extract_event_window`, `array_modes`, `audit_sonification`, `accessible_result`, and `instruct`.

`.kiro/settings/mcp.json` connects Kiro to `node packages/seance-mcp/dist/index.js` and auto-approves the analysis and recording tools used in the evidence run (`list_spirits`, `read_stream`, `record_trace`, `trace_stats`, `run_experiment`, `compare_traces`, `sensor_passport`, `extract_event_window`, `check_sync_skew`). Hook H2 still fires only when `record_trace` is actually called.

- **What it enabled:** Kiro inspected live WebSocket phone streams (`read_stream`), computed trace jitter/dropout stats (`trace_stats` verified `59.9 Hz`, `7.9%` jitter CV, `0` dropouts across `7,196` samples on `probe-pendulum_phoneA.seance` in `K0`), and runs experiments with `run_experiment`. Since 2 Dec 2026, `run_experiment` executes the same pendulum and free-fall analysis code as the Lab, and a test proves both give identical results on every bundled trace and on the real phone drop. Experiments it cannot analyse yet (e.g. the singing ruler) return no measurement rather than a number.
- **`context7` and `playwright`:** `context7` is enabled in `.kiro/settings/mcp.json` for library docs; `playwright` is configured but `"disabled": true` in `.kiro/settings/mcp.json` (and `poltergeist-lab/tasks.md` 8.2 notes Playwright E2E was deferred).

---

## 7. Property-Based Testing (`fast-check`)

The repository currently runs **62 `fc.assert` properties** across `packages/` and `apps/` (66 test files, 431 total tests passing). Key guarded requirements include:
- **Units & DSP (`seance-core`):** unit conversion round-trips, filter stability/attenuation, FFT Parseval energy conservation, clock-skew bounds (`array.property.test.ts`), and photogate aliasing/uncertainty propagation (`photogate.property.test.ts`).
- **Orientation & Avatars (`seance-avatars`):** 20+ quaternion properties (identity, continuity, unit-norm, slerp bounds) and Smoked Drum capacity/extremum preservation (`drum.property.test.ts`).
- **Audio & Sonification (`seance-sonify`, `banshee-choir`):** monotonic pitch/tremolo mapping, `[220, 1320] Hz` bounds, limiter clamp `<= 0.5`.
- **Oracle & Honest Results (`poltergeist-lab`):** monotonic error-to-tier ordering, `P-LAB-7` (relative uncertainty `> 20%` never returns `approves`), and `ClaimGuard` (`skeptic.property.test.ts` Property 4 checking `README.md` and evidence summaries).

**Real edge cases caught (`docs/dev-log.md`):** After a real phone spin test exposed a fake `"0.00 % error · Newton approves"` pass (caused by `0 ± 0` placeholder references and self-referential `reference = measured` bugs), `honest-results.test.ts`, `skeptic.property.test.ts`, and `oracle.property.test.ts` were added so `null` references, zero-vs-zero comparisons, and `> 20%` relative uncertainties can never silently pass again.

**Motion Twin spec → tasks → property-test flow:** For Motion Twin, we authored `.kiro/specs/motion-twin/` (`requirements.md`, `design.md`, `tasks.md`) and updated `.kiro/steering/physics.md` before writing `src/experiments/<id>/twin.ts`. Implementing `pendulum-g`, `free-fall`, `spin-find-chip`, the gate trio, `board-modes`, `singing-ruler`, and `coupled-pendulums` added 8 tests in `apps/poltergeist-lab/test/motion-twin.test.tsx` (including `fast-check` properties `P-TWIN-1` through `P-TWIN-7`)—raising the suite to **62 test files / 412 tests**—and `P-TWIN-7` caught that the bundled synthetic spin trace has `max(|ω_z|) = 0.0018 rad/s`, confirming `spinTwin` stays still with `"No spin detected"` rather than faking motion.

---

## 8. Kiro Powers (`power/`)

`power/` packages Séance's hardware and physics workflow as a reusable plugin:
- `power/plugin.json`: plugin metadata (`name: "seance"`, `version: "0.1.0"`, MIT license).
- `power/mcp.json`: preconfigured `npx -y seance-mcp@0.1.0 --offline --fixtures fixtures/traces` server.
- `power/skills/`: two structured skills (`seance-experiments` with `physics-rules.md` & `trace-format.md`; `seance-hardware` with `browser-support.md` & `transports-rules.md`).

This lets any web project import Séance's sensor-streaming and unit-checked physics conventions directly into Kiro.

---

## 9. How Kiro Fits With the Rest of the Workflow

Kiro was the source of the specs, steering, hooks and MCP tooling. Some implementation work ran in other tools against those same specs, and everything was checked by the same `pnpm typecheck` and `vitest` suite:
- **Built from Kiro specs in a separate coding agent:** the Oracle's "Too uncertain to judge" tier (R5.3, `P-LAB-7`), the Motion Twin (`.kiro/specs/motion-twin/`) and the replay input mapping (`L`, `h` → experiment inputs). The H4/H5/H8 hook commands (`pnpm typecheck`, the property tests) were run after each of those changes.
- **Done directly:** Vite/CI setup, phone-bridge alignment, responsive layout polish and hands-on hardware and browser checks (`docs/kiro-journal.md`).
- **After the evidence run:** `record_trace` saves every channel under its real id, axis-major. `run_experiment` runs the Lab's own pendulum and free-fall analysis, and `packages/seance-mcp/test/run-experiment.test.ts` proves the MCP and the Lab agree on every bundled trace and on the real drop.
- **Human review of the agent:** each diagnosis Kiro proposed was checked against the generated replay test before anything was applied. The fix that went in was to `record_trace`, which is where the replay test located the fault, and the reported drop height is the one the test computes (0.43 m).
