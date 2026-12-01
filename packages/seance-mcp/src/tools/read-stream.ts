import { decodeBatch } from "seance-core/transports/phone-bridge";

export interface ReadStreamInput {
  spiritId: string;
  channel: string;
  durationSeconds?: number;
  maxPoints?: number;
}

export interface StreamPoint {
  t: number;
  values: number[];
}

export interface ReadStreamResult {
  spiritId: string;
  channel: string;
  unit: string;
  points: StreamPoint[];
  decimated: boolean;
}

const CHANNEL_UNITS: Record<string, string> = {
  accel: "m/s^2",
  accelG: "m/s^2",
  gyro: "rad/s",
  "audio.spectrum": "dBFS",
  orientation: "rad",
};

export async function readStream(input: ReadStreamInput): Promise<ReadStreamResult> {
  const relayUrl = process.env["SEANCE_RELAY_URL"] ?? "ws://localhost:4000";
  const room = process.env["SEANCE_ROOM"] ?? "DEV1";
  const key = process.env["SEANCE_OBSERVER_KEY"] ?? "dev-only-not-a-secret";

  const duration = input.durationSeconds ?? 3;
  const maxPoints = input.maxPoints ?? 300;
  const unit = CHANNEL_UNITS[input.channel] ?? "unknown";
  const points: StreamPoint[] = [];

  try {
    const { default: WebSocket } = await import("ws");

    await new Promise<void>((resolve) => {
      const timeout = setTimeout(() => resolve(), duration * 1000 + 1000);
      const startTime = Date.now();

      try {
        const ws = new WebSocket(relayUrl);

        ws.on("open", () => {
          ws.send(JSON.stringify({
            type: "hello", version: 1, role: "observer",
            roomCode: room, resumeToken: key,
          }));
        });

        ws.on("message", (data: Buffer) => {
          try {
            const msg = JSON.parse(data.toString());
            const senderId = msg.peerId ?? msg.spiritId;
            if (msg.type === "batch" && senderId === input.spiritId) {
              if (msg.payload) {
                const decoded = decodeBatch(msg.payload);
                const ch = decoded.channels[input.channel];
                if (ch) {
                  for (let i = 0; i < ch.t.length; i++) {
                    points.push({
                      t: ch.t[i]!,
                      values: ch.values.map((axis) => axis[i] ?? 0),
                    });
                  }
                }
              } else if (msg.channels) {
                const channels = msg.channels as Record<string, Array<{ t: number; v: number[] }>>;
                const ch = channels[input.channel];
                if (ch) {
                  for (const s of ch) {
                    points.push({ t: s.t, values: s.v });
                  }
                }
              }
            }
          } catch { /* ignore */ }

          if (Date.now() - startTime >= duration * 1000) {
            clearTimeout(timeout);
            ws.close();
            resolve();
          }
        });

        ws.on("error", () => { clearTimeout(timeout); resolve(); });
      } catch { clearTimeout(timeout); resolve(); }
    });
  } catch { /* ws not available */ }

  let decimated = false;
  let result = points;
  if (points.length > maxPoints) {
    const step = Math.ceil(points.length / maxPoints);
    result = points.filter((_, i) => i % step === 0);
    decimated = true;
  }

  return {
    spiritId: input.spiritId,
    channel: input.channel,
    unit,
    points: result,
    decimated,
  };
}
