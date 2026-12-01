import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { ExperimentRunner } from "../lab/ExperimentRunner.js";
import { getExperimentById } from "../lab/registry.js";

interface TraceManifestEntry {
  id: string;
  file: string;
  experiment: string;
  device: string;
  label: string;
  cursed?: boolean;
}

interface TraceManifest {
  version: number;
  traces: TraceManifestEntry[];
}

export type ReplayPlayState = "loading" | "ready" | "playing" | "paused" | "done" | "error";

export function ReplayController({ traceId }: { traceId?: string }) {
  const [manifest, setManifest] = useState<TraceManifest | null>(null);
  const [selectedId, setSelectedId] = useState(traceId ?? "");
  const [playState, setPlayState] = useState<ReplayPlayState>("loading");
  const [speed, setSpeed] = useState(1);
  const [errorMsg, setErrorMsg] = useState("");
  const [traceData, setTraceData] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    fetch("/traces/bundled.json")
      .then((r) => r.json())
      .then((data: TraceManifest) => {
        setManifest(data);
        setSelectedId((prev) => prev || data.traces[0]?.id || "");
        setPlayState("ready");
      })
      .catch(() => {
        setErrorMsg("Could not load trace manifest.");
        setPlayState("error");
      });
  }, []);

  const loadTrace = useCallback(async (id: string) => {
    setPlayState("loading");
    try {
      const res = await fetch(`/traces/${id}.seance`);
      if (!res.ok) throw new Error(`Trace not found: ${id}`);
      const data = await res.json();
      setTraceData(data as Record<string, unknown>);
      setPlayState("ready");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load trace.");
      setPlayState("error");
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadTrace(selectedId);
    }
  }, [selectedId, loadTrace]);

  const selectedEntry = manifest?.traces.find((t) => t.id === selectedId);
  const experiment = selectedEntry ? getExperimentById(selectedEntry.experiment) : undefined;

  return (
    <div style={{ maxWidth: 1080, margin: "0 auto", padding: 16 }}>
      <div style={{ marginBottom: 14 }}>
        <Link to="/session" className="sx-ghost-btn">&larr; Séance lobby</Link>
      </div>
      <div style={{
        display: "inline-flex", alignItems: "center", gap: 8,
        padding: "4px 12px", background: "rgba(0,255,255,0.1)",
        borderRadius: 20, marginBottom: 16, fontSize: 12, color: "#b4a9d6",
      }}>
        <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#ff00ff", opacity: 0.6 }} />
        Recorded {selectedEntry?.device ?? "device"} · Replay
      </div>

      {playState === "loading" && <p style={{ color: "#b4a9d6" }}>Loading trace...</p>}

      {playState === "error" && (
        <div>
          <p style={{ color: "#f66", marginBottom: 8 }}>{errorMsg}</p>
          <button onClick={() => selectedId && loadTrace(selectedId)} style={btnStyle}>Retry</button>
        </div>
      )}

      {manifest && (playState === "ready" || playState === "playing" || playState === "paused" || playState === "done") && (
        <>
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, color: "#8a7bb5", marginBottom: 4, display: "block" }}>Trace</label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              style={{
                padding: "6px 10px", background: "#1a0a2e", border: "1px solid #3d2466",
                borderRadius: 4, color: "#eee8ff", fontSize: 13, width: "100%",
              }}
            >
              {manifest.traces.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label} {t.cursed ? "(cursed)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="sx-box" style={{ display: "flex", gap: 10, marginBottom: 20, padding: 12, flexWrap: "wrap", alignItems: "center" }}>
            <button
              onClick={() => {
                if (playState === "done") {
                  setPlayState("playing");
                } else {
                  setPlayState(playState === "playing" ? "paused" : "playing");
                }
              }}
              className="sx-btn sx-btn--small"
            >
              {playState === "playing" ? "⏸ Pause" : playState === "done" ? "↻ Replay" : "▶ Play"}
            </button>
            <select
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              aria-label="Replay speed"
              style={{ ...btnStyle, minWidth: 68, fontFamily: "var(--sx-font-mono)" }}
            >
              <option value={1}>1×</option>
              <option value={4}>4×</option>
            </select>
            <button onClick={() => setPlayState("done")} className="sx-ghost-btn">Skip to Verdict →</button>
          </div>

          {experiment && traceData && (
            <ExperimentRunner
              key={selectedId}
              experiment={experiment}
              replay={{
                trace: traceData,
                playState,
                speed,
                onPlayStateChange: setPlayState,
              }}
            />
          )}
        </>
      )}
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  padding: "6px 16px", background: "#1a0a2e", border: "1px solid #3d2466",
  color: "#c9bfe6", borderRadius: 4, cursor: "pointer", fontSize: 12,
};
