import type { TwinPose, TwinTrack } from "../types.js";

interface FreeFallViewProps {
  readonly track: TwinTrack;
  readonly currentPose: TwinPose;
  readonly modelPose: TwinPose | null;
  readonly showModel: boolean;
  readonly currentIndex: number;
}

export function FreeFallView({
  track,
  currentPose,
  modelPose,
  showModel,
  currentIndex,
}: FreeFallViewProps) {
  const dropY = 22 + (currentPose.dropProgress ?? 0) * 86;
  const mDropY = 22 + (modelPose?.dropProgress ?? 0) * 86;
  const hM = Number(track.meta?.fallHeightM ?? 0.5);

  // |a| trace at bottom (y = 166 down to 132)
  const frames = track.frames;
  const step = Math.max(1, Math.floor(frames.length / 140));
  const maxA = Math.max(12, ...frames.map((f) => f.accelMag ?? 0));
  const pts: string[] = [];
  for (let i = 0; i < frames.length; i += step) {
    const x = 16 + (i / Math.max(1, frames.length - 1)) * 288;
    const y = 166 - ((frames[i]!.accelMag ?? 0) / maxA) * 32;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  const dropStartMs = Number(track.meta?.dropStartMs ?? 0);
  const dropEndMs = Number(track.meta?.dropEndMs ?? 0);
  const dur = Math.max(1, track.durationMs);
  const shadeX = 16 + (dropStartMs / dur) * 288;
  const shadeW = Math.max(4, ((dropEndMs - dropStartMs) / dur) * 288);

  return (
    <svg viewBox="0 0 320 180" width="100%" role="img" aria-label="Free Fall Motion Twin" style={{ display: "block", height: "auto" }}>
      {/* Cushion */}
      <rect x="40" y="114" width="120" height="10" rx="4" fill="#2d1b4e" stroke="#8a7bb5" strokeWidth="1.5" />

      {/* Theory ghost */}
      {showModel && modelPose && (
        <g opacity="0.45">
          <rect x="112" y={mDropY - 12} width="16" height="24" rx="3" fill="none" stroke="#ffe066" strokeWidth="1.5" strokeDasharray="3 2" />
          <text x="134" y={mDropY + 3} fill="#ffe066" fontSize="9">Model (9.81)</text>
        </g>
      )}

      {/* Reconstructed phone */}
      <rect x="88" y={dropY - 12} width="16" height="24" rx="3" fill="#1b0b33" stroke="#00ffff" strokeWidth="2" />

      {/* Impact flash */}
      {currentPose.impactFlash && (
        <circle cx="96" cy="114" r="18" fill="rgba(255, 0, 255, 0.3)" stroke="#ff00ff" strokeWidth="2" />
      )}

      <text x="190" y="42" fill="#00ffff" fontSize="11" fontFamily="monospace">
        h = {(hM * 100).toFixed(1)} cm
      </text>
      <text x="190" y="58" fill="#b4a9d6" fontSize="10" fontFamily="monospace">
        |a| = {(currentPose.accelMag ?? 0).toFixed(1)} m/s²
      </text>

      {/* Shaded |a|≈0 window */}
      <rect x={shadeX} y="132" width={shadeW} height="36" fill="rgba(0, 255, 255, 0.14)" />
      {pts.length > 1 && <polyline points={pts.join(" ")} fill="none" stroke="#00ffff" strokeWidth="1.4" />}
      {frames.length > 1 && (
        <circle
          cx={16 + (currentIndex / Math.max(1, frames.length - 1)) * 288}
          cy={166 - ((currentPose.accelMag ?? 0) / maxA) * 32}
          r="3"
          fill="#ff00ff"
        />
      )}
    </svg>
  );
}
