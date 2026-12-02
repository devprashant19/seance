# Deployment Guide — Vercel (Single Origin) + Railway (Relay)

Séance deploys as **one origin on Vercel** (Poltergeist Lab at `/` and Banshee Choir at `/choir/`) backed by **`seance-relay` on Railway** over `wss://`.

## Architecture

```
Phone (sensors) ──► WSS (Railway: seance-relay) ──► WSS ──► Laptop (Vercel: / and /choir/)
```

---

## 1. Deploy Relay on Railway (`packages/seance-relay`)

1. Create a new Railway service from `devprashant19/seance` (repo root).
2. Build, start and health-check settings come from **`railway.json`** at the repo root:
   - **Build:** `pnpm install --frozen-lockfile && pnpm --filter seance-core build && pnpm --filter seance-relay build`
   - **Start:** `node packages/seance-relay/dist/main.js`
   - **Health check:** `/healthz`
3. **Environment variables:**
   - `PORT`: provided by Railway (default `4000` locally)
   - `ALLOWED_ORIGINS`: `https://<your-vercel-domain>,http://localhost:5173,http://localhost:5174`
4. **Health check:**
   - Path: `/healthz`
   - Expected response: `200 OK` with `{"status":"ok","rooms":N}`
5. Copy the generated Railway `wss://...` URL for the Vercel build.

---

## 2. Deploy Both Apps on One Origin (Vercel)

Serving Poltergeist Lab at `/` and Banshee Choir at `/choir/` on the **same origin** keeps QR links, WebSocket origin checks, and Permissions-Policy unified.

1. Create a Vercel project from `devprashant19/seance` with the **repo root** as the root directory. Leave the framework preset as "Other".
2. **Environment variable:** `VITE_RELAY_URL` = `wss://<your-railway-relay-host>` (set it for Production *and* Preview).
3. Everything else comes from **`vercel.json`** at the repo root:
   - **Install:** `pnpm install --frozen-lockfile`
   - **Build:** `node scripts/build-web.mjs`. It builds the core packages and both apps, then copies the Choir into `apps/poltergeist-lab/dist/choir/`
   - **Output:** `apps/poltergeist-lab/dist`
   - **Rewrites:** `/choir/*` → `/choir/index.html`, everything else → `/index.html`. Real files such as `/join.html`, `/assets/*` and `/traces/*` are served as they are.
   - **Headers:** `Permissions-Policy` for motion sensors, microphone, camera and wake-lock; long-term caching for hashed assets.
4. Test the same build locally: `VITE_RELAY_URL=wss://<relay> node scripts/build-web.mjs`, then serve `apps/poltergeist-lab/dist`.

---

## 3. Smoke Test Checklist

| Check | Scenario | Expected Result | Status |
|---|---|---|---|
| S1 | Incognito Landing (your Vercel URL) | Landing renders, QR code displays, zero console errors | ✅ Pass (owner, 2 Dec 2026) |
| S2 | Mobile Camera QR | Opens `/join/:code` in Safari (iOS) / Chrome (Android) | ✅ Pass (owner, 2 Dec 2026) |
| S3 | Begin Tap | Triggers single synchronous gesture for Motion/Orientation permission | ✅ Pass (owner, 2 Dec 2026) |
| S4 | Live Motion Link | Ghost rotates smoothly and Lab streams live data | ✅ Pass (owner, 2 Dec 2026) |
| S5 | Choir (`/choir/`) | Audio starts, keyboard (`A`–`K`) and phone voices sing in sync | ✅ Pass (owner, 2 Dec 2026) |
| S6 | Replay Mode (`/replay`) | 5 bundled demo traces (2 pendulum, 1 cursed pendulum, 1 free fall, 1 spin) replay to their expected results offline | ✅ Pass (owner, 2 Dec 2026) |
| S7 | Relay `/healthz` | Returns `{"status":"ok","rooms":...}` | ✅ Pass (owner, 2 Dec 2026) |
