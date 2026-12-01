const CONNECT_TIMEOUT_MS = 3000;
const PEER_SETTLE_MS = 200;

export interface SpiritInfo {
  spiritId: string;
  kind: string;
  capabilities: string[];
  label: string;
}

export interface ListSpiritsResult {
  mode: "online" | "offline";
  spirits: SpiritInfo[];
}

export async function listSpirits(): Promise<ListSpiritsResult> {
  const relayUrl = process.env["SEANCE_RELAY_URL"] ?? "ws://localhost:4000";
  const room = process.env["SEANCE_ROOM"] ?? "DEV1";
  const observerKey = process.env["SEANCE_OBSERVER_KEY"] ?? "dev-only-not-a-secret";

  try {
    const { default: WebSocket } = await import("ws");
    return await new Promise<ListSpiritsResult>((resolve) => {
      const spirits = new Map<string, SpiritInfo>();
      let settled = false;
      let settleTimer: ReturnType<typeof setTimeout> | undefined;

      const finish = (result: ListSpiritsResult, ws?: InstanceType<typeof WebSocket>) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (settleTimer) clearTimeout(settleTimer);
        try {
          ws?.close();
        } catch { /* ignore */ }
        resolve(result);
      };

      const timer = setTimeout(() => {
        finish({ mode: "offline", spirits: [] });
      }, CONNECT_TIMEOUT_MS);

      try {
        const ws = new WebSocket(relayUrl);

        ws.on("open", () => {
          ws.send(JSON.stringify({
            type: "hello",
            version: 1,
            role: "observer",
            roomCode: room,
            resumeToken: observerKey,
          }));
        });

        ws.on("message", (data: Buffer) => {
          try {
            const msg = JSON.parse(data.toString());
            if (msg.type === "roster" && Array.isArray(msg.spirits)) {
              finish({
                mode: "online",
                spirits: (msg.spirits as SpiritInfo[]).map((s) => ({
                  spiritId: s.spiritId,
                  kind: s.kind ?? "unknown",
                  capabilities: s.capabilities ?? [],
                  label: s.label ?? s.spiritId,
                })),
              }, ws);
            } else if (msg.type === "peer-joined" && typeof msg.peerId === "string") {
              spirits.set(msg.peerId, {
                spiritId: msg.peerId,
                kind: "poltergeist",
                capabilities: Array.isArray(msg.capabilities) ? msg.capabilities : [],
                label: typeof msg.name === "string" && msg.name ? msg.name : msg.peerId,
              });
            } else if (msg.type === "welcome") {
              settleTimer = setTimeout(() => {
                finish({ mode: "online", spirits: [...spirits.values()] }, ws);
              }, PEER_SETTLE_MS);
            }
          } catch { /* ignore parse errors */ }
        });

        ws.on("error", () => {
          finish({ mode: "offline", spirits: [] }, ws);
        });
      } catch {
        finish({ mode: "offline", spirits: [] });
      }
    });
  } catch {
    return { mode: "offline", spirits: [] };
  }
}
