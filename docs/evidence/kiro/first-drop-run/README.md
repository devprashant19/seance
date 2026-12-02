# First real-phone drop run (2 Dec 2026): a bug caught by hook H2

**What ran (inside Kiro):**
1. The `seance` MCP tool `record_trace` recorded a real phone (`p1`) being dropped about 40 cm onto a pillow: 361 samples at 59.7 Hz, no dropouts.
2. Hook **H2** (`h2-haunting-to-test-mcp`, then `h2-haunting-to-test-file`) turned the recording into `trace-mx5pbma5-skfxpx.replay.test.ts`.
3. Hook **H7** checked the trace schema.

**Result:** the generated replay test **failed**. It measured h = 61.46 m against the expected 0.40 ± 0.05 m. As H2's instructions require, nobody loosened the tolerance or edited the trace.

**Root cause** (found afterwards in `packages/seance-mcp/src/tools/record-trace.ts`):
- The tool preferred the phone's `accel` channel, which is acceleration *with gravity removed*, but saved it under the id `accelG`, which should *include* gravity. The phone therefore read about 0 g for the whole 6 s, the free-fall detector saw one 6-second "fall", and ½·g·t² gave about 61 m.
- It also stored samples row-major (`[sample][axis]`), while `decodeTrace` expects axis-major (`[axis][sample]`).

**Fix:** `record_trace` now saves every channel under its real id (`accelG`, `accel`, `gyro`, …) in the standard axis-major layout. It is covered by `packages/seance-mcp/test/record-trace.test.ts`.

**Also found in this session:** the relay never forwarded phone batches to observers, so `read_stream` and `record_trace` could not receive data. It now does (`packages/seance-relay/src/routing.ts`), covered by `packages/seance-relay/test/server.test.ts`.

The original trace and the generated test are kept here, unchanged, as evidence. The test is renamed `.txt` so it doesn't run in CI.
