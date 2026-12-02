import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createTraceId, type GhostTrace, computeTimingStats } from "seance-core";
import { decodeBatch } from "seance-core/transports/phone-bridge";

export interface RecordTraceInput {
  spiritId: string;
  durationSeconds: number;
  label?: string;
  experiment?: string;
}

export interface RecordTraceResult {
  path: string;
  id: string;
  samples: number;
  durationMs: number;
  meanHz: number;
}

export async function recordTrace(input: RecordTraceInput): Promise<RecordTraceResult> {
  const relayUrl = process.env["SEANCE_RELAY_URL"] ?? "ws://localhost:4000";
  const room = process.env["SEANCE_ROOM"] ?? "DEV1";
  const key = process.env["SEANCE_OBSERVER_KEY"] ?? "dev-only-not-a-secret";

  const id = createTraceId();
  const store = new Map<string, RecordedChannel>();

  const { default: WebSocket } = await import("ws");

  await new Promise<void>((resolveP, reject) => {
    const timeout = setTimeout(() => {
      resolveP();
    }, input.durationSeconds * 1000 + 2000);

    try {
      const ws = new WebSocket(relayUrl);
      const startTime = Date.now();

      ws.on("open", () => {
        ws.send(JSON.stringify({
          type: "hello",
          version: 1,
          role: "observer",
          roomCode: room,
          resumeToken: key,
        }));
      });

      ws.on("message", (data: Buffer) => {
        try {
          const msg = JSON.parse(data.toString());
          const senderId = msg.peerId ?? msg.spiritId;
          if (msg.type === "batch" && senderId === input.spiritId) {
            if (msg.payload) {
              const decoded = decodeBatch(msg.payload);
              for (const [chId, ch] of Object.entries(decoded.channels)) {
                appendSamples(store, chId, Array.from(ch.t), ch.values.map((axis) => Array.from(axis)));
              }
            } else if (msg.channels) {
              const channels = msg.channels as Record<string, Array<{ t: number; v: number[] }>>;
              for (const [chId, samples] of Object.entries(channels)) {
                const axes = samples[0]?.v.length ?? 0;
                appendSamples(store, chId, samples.map((x) => x.t), Array.from({ length: axes }, (_, a) => samples.map((x) => x.v[a] ?? 0)));
              }
            }
          }
        } catch { /* ignore */ }

        if (Date.now() - startTime >= input.durationSeconds * 1000) {
          clearTimeout(timeout);
          ws.close();
          resolveP();
        }
      });

      ws.on("error", () => {
        clearTimeout(timeout);
        reject(new Error("Failed to connect to relay for recording"));
      });
    } catch (err) {
      clearTimeout(timeout);
      reject(err);
    }
  });

  const trace = buildRecordedTrace(store, {
    id,
    label: input.label ?? `Recording of ${input.spiritId}`,
    experiment: input.experiment,
    spiritId: input.spiritId,
    createdAt: new Date().toISOString(),
  });
  const primary = store.get("accelG") ?? store.get("accel") ?? [...store.values()][0];
  const timestamps = primary?.t ?? [];

  const outDir = resolve(process.cwd(), "fixtures/traces");
  const outPath = resolve(outDir, `${id}.seance`);
  writeFileSync(outPath, JSON.stringify(trace, null, 2));

  const timing = computeTimingStats(timestamps);

  return {
    path: outPath,
    id,
    samples: timestamps.length,
    durationMs: timestamps.length > 1 ? timestamps[timestamps.length - 1]! - timestamps[0]! : 0,
    meanHz: timing.meanHz,
  };
}

/** One recorded channel, stored axis-major (data[axis][sample]) like every other .seance trace. */
export interface RecordedChannel {
  t: number[];
  data: number[][];
}

/** Units for the phone-bridge channel ids. accel excludes gravity; accelG includes it. */
const CHANNEL_UNITS: Record<string, string> = {
  accelG: "m/s^2",
  accel: "m/s^2",
  gyro: "rad/s",
  orientation: "rad",
};

/** Append one batch of samples for a channel, keeping the channel's own id and axis-major layout. */
export function appendSamples(store: Map<string, RecordedChannel>, id: string, t: readonly number[], axes: readonly (readonly number[])[]): void {
  let ch = store.get(id);
  if (!ch) {
    ch = { t: [], data: axes.map(() => []) };
    store.set(id, ch);
  }
  for (let i = 0; i < t.length; i++) {
    ch.t.push(t[i]!);
    for (let a = 0; a < ch.data.length; a++) ch.data[a]!.push(axes[a]?.[i] ?? 0);
  }
}

/** Build a seance-trace from recorded channels: every channel under its real id, axis-major. */
export function buildRecordedTrace(
  store: Map<string, RecordedChannel>,
  meta: { id: string; label: string; experiment?: string; spiritId: string; createdAt: string },
): GhostTrace {
  const axisNames = (n: number) => (n === 3 ? ["x", "y", "z"] : Array.from({ length: n }, (_, i) => `a${i}`));
  return {
    format: "seance-trace",
    version: 1,
    id: meta.id,
    label: meta.label,
    experiment: meta.experiment,
    createdAt: meta.createdAt,
    spiritId: meta.spiritId,
    channels: [...store.entries()].map(([chId, ch]) => ({
      id: chId,
      unit: CHANNEL_UNITS[chId] ?? "1",
      axes: axisNames(ch.data.length),
      t: ch.t,
      data: ch.data,
    })),
  } as GhostTrace;
}
