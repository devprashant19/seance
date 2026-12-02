import type { RecorderState } from "../looper/index.js";

export interface LoopView {
  id: string;
  /** Who was recorded, e.g. "You (keyboard)". */
  name: string;
  color: string;
  bars: number;
  muted: boolean;
  /** 0–1 position in the loop. */
  progress: number;
}

export interface LoopSource {
  id: string;
  name: string;
}

interface LooperPanelProps {
  bpm: number;
  beat: number;
  beatsPerBar: number;
  bars: number;
  sourceId: string;
  sources: readonly LoopSource[];
  recorderState: RecorderState;
  loops: readonly LoopView[];
  onBpmChange: (bpm: number) => void;
  onBarsChange: (bars: number) => void;
  onSourceChange: (id: string) => void;
  onRecord: () => void;
  onMuteLoop: (id: string) => void;
  onRemoveLoop: (id: string) => void;
}

const BAR_CHOICES = [1, 2, 4] as const;

/** Bar-synced motion looper: records a singer's pitch, filter and gate for 1–4 bars and plays it back. */
export function LooperPanel(p: LooperPanelProps) {
  const busy = p.recorderState === "armed" || p.recorderState === "recording";
  const recordLabel =
    p.recorderState === "armed" ? "Armed: starts on the next bar…" :
    p.recorderState === "recording" ? "● Recording…" :
    `● Record ${p.bars} bar${p.bars > 1 ? "s" : ""}`;

  return (
    <section className="sx-box" aria-label="Looper" style={{ padding: "12px 14px", marginTop: 12 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center" }}>
        <span className="sx-kicker" style={{ margin: 0 }}>Looper</span>

        <span aria-label={`Beat ${p.beat + 1} of ${p.beatsPerBar}`} style={{ display: "flex", gap: 4 }}>
          {Array.from({ length: p.beatsPerBar }, (_, i) => (
            <span
              key={i}
              aria-hidden="true"
              style={{
                width: 10, height: 10, borderRadius: "50%",
                background: i === p.beat ? (i === 0 ? "var(--sx-pink)" : "var(--sx-cyan)") : "var(--sx-line)",
                boxShadow: i === p.beat ? "0 0 8px var(--sx-pink)" : "none",
              }}
            />
          ))}
        </span>

        <label style={labelStyle}>
          Tempo
          <input
            type="range" min={60} max={160} step={1} value={p.bpm}
            onChange={(e) => p.onBpmChange(Number(e.target.value))}
            disabled={busy || p.loops.length > 0}
            title={p.loops.length > 0 ? "Remove the loops to change tempo" : "Beats per minute"}
            style={{ width: 90 }}
          />
          <span style={{ minWidth: 56 }}>{p.bpm} BPM</span>
        </label>

        <label style={labelStyle}>
          Loop
          <select value={p.sourceId} onChange={(e) => p.onSourceChange(e.target.value)} disabled={busy} style={selectStyle}>
            {p.sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>

        <label style={labelStyle}>
          Length
          <select value={p.bars} onChange={(e) => p.onBarsChange(Number(e.target.value))} disabled={busy} style={selectStyle}>
            {BAR_CHOICES.map((b) => <option key={b} value={b}>{b} bar{b > 1 ? "s" : ""}</option>)}
          </select>
        </label>

        <button
          onClick={p.onRecord}
          disabled={busy || p.sources.length === 0}
          className={busy ? "sx-ghost-btn sx-ghost-btn--pink" : "sx-ghost-btn"}
          aria-live="polite"
        >
          {recordLabel}
        </button>
      </div>

      {p.loops.length > 0 ? (
        <ul style={{ listStyle: "none", padding: 0, margin: "12px 0 0", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 8 }}>
          {p.loops.map((l, i) => (
            <li key={l.id} className="sx-card" style={{ padding: "8px 12px", borderLeft: `3px solid ${l.color}`, opacity: l.muted ? 0.55 : 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ flex: 1, minWidth: 0, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  Loop {i + 1} · {l.name} · {l.bars} bar{l.bars > 1 ? "s" : ""}
                </span>
                <button onClick={() => p.onMuteLoop(l.id)} aria-pressed={l.muted} title="Mute loop" style={miniBtn(l.muted)}>M</button>
                <button onClick={() => p.onRemoveLoop(l.id)} title="Remove loop" aria-label={`Remove loop ${i + 1}`} style={miniBtn(false)}>✕</button>
              </div>
              <div aria-hidden="true" style={{ height: 3, marginTop: 6, background: "var(--sx-line)" }}>
                <div style={{ height: 3, width: `${Math.round(l.progress * 100)}%`, background: l.color }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="sx-muted" style={{ fontSize: 13, margin: "10px 0 0" }}>
          Pick a singer, press Record, and sing: the loop starts on the next bar and keeps playing in time. Up to 4 loops.
        </p>
      )}
    </section>
  );
}

const labelStyle: React.CSSProperties = { display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "var(--sx-muted)" };
const selectStyle: React.CSSProperties = { padding: "5px 8px", fontSize: 14 };

function miniBtn(active: boolean): React.CSSProperties {
  return {
    width: 30, height: 30, cursor: "pointer", fontSize: 10, padding: 0,
    fontFamily: "var(--sx-font-pixel)",
    border: `1px solid ${active ? "var(--sx-pink)" : "var(--sx-line)"}`,
    background: active ? "rgba(255,0,255,0.3)" : "rgba(10,5,20,0.8)",
    color: active ? "#fff" : "var(--sx-dim)",
    boxShadow: active ? "0 0 8px var(--sx-pink)" : "none",
  };
}
