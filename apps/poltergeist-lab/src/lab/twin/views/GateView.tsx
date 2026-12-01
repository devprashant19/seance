import type { TwinPose, TwinTrack } from "../types.js";

interface GateViewProps {
  readonly track: TwinTrack;
  readonly currentPose: TwinPose;
  readonly modelPose: TwinPose | null;
  readonly showModel: boolean;
}

export function GateView({ track, currentPose, modelPose, showModel }: GateViewProps) {
  const events = track.events ?? [];
  const t0 = Number(track.meta?.t0 ?? 0);
  const dur = Math.max(1, track.durationMs);

  return (
    <svg viewBox="0 0 320 180" width="100%" role="img" aria-label="Optical Gate Motion Twin" style={{ display: "block", height: "auto" }}>
      {track.kind === "gate-period" && (
        <>
          <line x1="160" y1="16" x2="160" y2="112" stroke="rgba(255, 0, 255, 0.35)" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="160" cy="84" r="10" fill={currentPose.crossingActive ? "#00ffff" : "#1b0b33"} stroke="#00ffff" strokeWidth="2" />
          <text x="12" y="28" fill="#00ffff" fontSize="11" fontFamily="monospace">
            Beam crossings: {events.length}
          </text>
        </>
      )}

      {track.kind === "gate-rpm" && (
        <>
          <circle cx="160" cy="70" r="46" fill="none" stroke="#00ffff" strokeWidth="2" />
          <g transform={`rotate(${(((currentPose.angleRad ?? 0) * 180) / Math.PI).toFixed(1)} 160 70)`}>
            <line x1="114" y1="70" x2="206" y2="70" stroke="#00ffff" strokeWidth="2" />
            <line x1="160" y1="24" x2="160" y2="116" stroke="#00ffff" strokeWidth="2" />
          </g>
          <text x="12" y="28" fill="#00ffff" fontSize="11" fontFamily="monospace">
            Spoke ticks: {events.length}
          </text>
        </>
      )}

      {track.kind === "gate-speed" && (
        <>
          <line x1="80" y1="24" x2="80" y2="110" stroke="#00ffff" strokeWidth="2" strokeDasharray="3 3" />
          <line x1="240" y1="24" x2="240" y2="110" stroke="#00ffff" strokeWidth="2" strokeDasharray="3 3" />
          <circle cx={80 + (currentPose.dropProgress ?? 0) * 160} cy="68" r="9" fill="#ff00ff" stroke="#ffffff" strokeWidth="1.5" />
          {showModel && modelPose && (
            <circle cx={80 + (modelPose.dropProgress ?? 0) * 160} cy="68" r="9" fill="none" stroke="#ffe066" strokeWidth="1.5" strokeDasharray="3 2" />
          )}
          <text x="66" y="20" fill="#b4a9d6" fontSize="9">Gate 1</text>
          <text x="226" y="20" fill="#b4a9d6" fontSize="9">Gate 2</text>
        </>
      )}

      {/* Event timeline strip: exact camera.gate timestamps */}
      <line x1="16" y1="150" x2="304" y2="150" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
      {events.map((ev, i) => {
        const x = 16 + ((ev - t0) / dur) * 288;
        return (
          <line key={i} x1={x} y1="138" x2={x} y2="162" stroke="#00ffff" strokeWidth="2" />
        );
      })}
      {showModel && (
        <text x="16" y="174" fill="#ffe066" fontSize="9">
          Model: ideal timing ticks
        </text>
      )}
    </svg>
  );
}
