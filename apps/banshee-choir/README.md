# Banshee Choir (`apps/banshee-choir`)

Multi-device spatial Web Audio synthesizer where every connected phone becomes a singing ghost, with keyboard fallback (`Space` + `A`–`K`) and a bar-quantized Ghost Looper.

## How it uses `seance-core`

- **Transports & Clock Sync:** Connects to `seance-relay` via `seance-core`'s phone-bridge transport so multiple phones share a synchronized room and stream orientation/touch/acceleration frames.
- **Spirit Lifecycle & Moods:** Uses `BaseSpirit` state transitions and `seance-avatars` mood visuals to reflect connection health on stage.
- **Canonical Channels:** Reads normalized `control.touch`, orientation, and acceleration channels from `seance-core` to drive pitch, formant filter cutoff, and tremolo.

## Run locally

```bash
# From repo root
pnpm --filter seance-core build
pnpm dev:relay           # Terminal 1 (ws://localhost:4000)
pnpm -F banshee-choir dev    # Terminal 2 (http://localhost:5174/choir/)
```
