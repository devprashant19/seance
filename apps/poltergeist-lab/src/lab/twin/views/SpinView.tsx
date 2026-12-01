import type { TwinPose, TwinTrack } from "../types.js";

interface SpinViewProps {
  readonly track: TwinTrack;
  readonly currentPose: TwinPose;
  readonly modelPose: TwinPose | null;
  readonly showModel: boolean;
}

export function SpinView({ track, currentPose, modelPose, showModel }: SpinViewProps) {
  const cx = 160;
  const cy = 90;
  const deg = (((currentPose.angleRad ?? 0) * 180) / Math.PI) % 360;
  const rxM = Number(track.meta?.rxM ?? 0);
  const ryM = Number(track.meta?.ryM ?? 0);
  const rM = Number(track.meta?.chipRadiusM ?? 0);
  // Scale phone outline (72mm x 150mm) -> 54px x 112px
  const scale = 750;
  const dotX = cx + rxM * scale;
  const dotY = cy - ryM * scale;

  return (
    <svg viewBox="0 0 320 180" width="100%" role="img" aria-label="Spin Motion Twin" style={{ display: "block", height: "auto" }}>
      <circle cx={cx} cy={cy} r="68" fill="none" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />

      {showModel && modelPose && (
        <g opacity="0.45">
          <circle
            cx={cx}
            cy={cy}
            r={Math.max(4, Math.min(55, (modelPose.chipRadiusM ?? rM) * scale))}
            fill="none"
            stroke="#ffe066"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <text x={cx + 42} y="24" fill="#ffe066" fontSize="9">Model r</text>
        </g>
      )}

      <g transform={`rotate(${deg.toFixed(1)} ${cx} ${cy})`}>
        <rect x={cx - 27} y={cy - 56} width="54" height="112" rx="8" fill="#180a2e" stroke="#00ffff" strokeWidth="2" />
        <circle cx={cx} cy={cy} r="2.5" fill="#8a7bb5" />
        <circle cx={dotX} cy={dotY} r="5" fill="#ff00ff" stroke="#ffffff" strokeWidth="1" />
      </g>

      <text x="12" y="24" fill="#00ffff" fontSize="11" fontFamily="monospace">
        r = {(rM * 100).toFixed(2)} cm
      </text>
      <text x="12" y="40" fill="#b4a9d6" fontSize="10" fontFamily="monospace">
        ω_z = {Number(track.meta?.meanSpinRateHz ?? 0).toFixed(1)} rev/s
      </text>
    </svg>
  );
}
