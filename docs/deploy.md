# Deployment Guide — Vercel (Single Origin) + Railway (Relay)

Séance deploys as **one origin on Vercel** (Poltergeist Lab at `/` and Banshee Choir at `/choir/`) backed by **`seance-relay` on Railway** over `wss://`.

## Architecture

```
Phone (sensors) ──► WSS (Railway: seance-relay) ──► WSS ──► Laptop (Vercel: / and /choir/)
```

---

## 1. Deploy Relay on Railway (`packages/seance-relay`)

1. Create a new Railway service from `devprashant19/seance`.
2. **Root Directory:** repo root (so workspace dependencies resolve) or `packages/seance-relay` with workspace install.
   - **Build command:** `pnpm install && pnpm --filter seance-core build && pnpm --filter seance-relay build`
   - **Start command:** `node packages/seance-relay/dist/main.js`
3. **Environment variables:**
   - `PORT`: provided by Railway (default `4000` locally)
   - `ALLOWED_ORIGINS`: `{{LIVE_URL}},http://localhost:5173,http://localhost:5174`
4. **Health check:**
   - Path: `/healthz`
   - Expected response: `200 OK` with `{"status":"ok","rooms":N}`
5. Copy the generated Railway `wss://...` URL for the Vercel build.

---

## 2. Deploy Both Apps on One Origin (Vercel)

Serving Poltergeist Lab at `/` and Banshee Choir at `/choir/` on the **same origin** keeps QR links, WebSocket origin checks, and Permissions-Policy unified.

1. Create a Vercel project connected to `devprashant19/seance`.
2. **Environment variable:**
   - `VITE_RELAY_URL`: `wss://<your-railway-relay-host>`
3. **Build command (from repo root):**
   ```bash
   pnpm install && pnpm --filter seance-core build && pnpm --filter seance-sonify build && pnpm --filter poltergeist-lab build && pnpm --filter banshee-choir build && mkdir -p apps/poltergeist-lab/dist/choir && cp -r apps/banshee-choir/dist/* apps/poltergeist-lab/dist/choir/
   ```
4. **Output Directory:** `apps/poltergeist-lab/dist`
5. **SPA Rewrites (`vercel.json` at repo root or project settings):**
   - Route `/choir/(.*)` → `/choir/index.html`
   - Route `/(.*)` (non-asset paths) → `/index.html`
6. **Headers:**
   - `Permissions-Policy: accelerometer=(self), gyroscope=(self), microphone=(self), wake-lock=(self)`

---

## 3. Smoke Test Checklist

| Check | Scenario | Expected Result | Status |
|---|---|---|---|
| S1 | Incognito Landing (`{{LIVE_URL}}`) | Landing renders, QR code displays, zero console errors | not run yet |
| S2 | Mobile Camera QR | Opens `/join/:code` in Safari (iOS) / Chrome (Android) | not run yet |
| S3 | Begin Tap | Triggers single synchronous gesture for Motion/Orientation permission | not run yet |
| S4 | Live Motion Link | Ghost rotates smoothly and Lab streams live data | not run yet |
| S5 | Choir (`/choir/`) | Audio starts, keyboard (`A`–`K`) and phone voices sing in sync | not run yet |
| S6 | Replay Mode (`/replay`) | 7 bundled traces produce calibrated physics results offline | not run yet |
| S7 | Relay `/healthz` | Returns `{"status":"ok","rooms":...}` | not run yet |
