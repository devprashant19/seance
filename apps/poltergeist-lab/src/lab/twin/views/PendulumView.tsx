import type { TwinPose, TwinTrack } from "../types.js";

interface PendulumViewProps {
  readonly track: TwinTrack;
  readonly currentPose: TwinPose;
  readonly modelPose: TwinPose | null;
  readonly showModel: boolean;
  readonly currentIndex: number;
}

export function PendulumView({
  track,
  currentPose,
  modelPose,
  showModel,
  currentIndex,
}: PendulumViewProps) {
  const lengthM = Number(track.meta?.lengthM ?? 0.6);
  const pivotX = 160;
  const pivotY = 18;
  // Map [0.1, 2.0] m string length proportionally into [48, 104] px
  const rodPx = Math.max(48, Math.min(104, 42 + lengthM * 32));
  const angle = currentPose.angleRad ?? 0;
  const bobX = pivotX + rodPx * Math.sin(angle);
  const bobY = pivotY + rodPx * Math.cos(angle);

  // Recent bob arc trail (last 36 frames)
  const startIdx = Math.max(0, currentIndex - 36);
  const trailPts = track.frames.slice(startIdx, currentIndex + 1).map((f) => {
    const a = f.angleRad ?? 0;
    return `${(pivotX + rodPx * Math.sin(a)).toFixed(1)},${(pivotY + rodPx * Math.cos(a)).toFixed(1)}`;
  });

  // Angle-over-time curve at bottom (y = 148 ± 16)
  const frames = track.frames;
  const maxAng = Math.max(0.08, Number(track.meta?.maxAngleRad ?? 0.2));
  const step = Math.max(1, Math.floor(frames.length / 140));
  const curvePts: string[] = [];
  for (let i = 0; i < frames.length; i += step) {
    const x = 16 + (i / Math.max(1, frames.length - 1)) * 288;
    const y = 152 - ((frames[i]!.angleRad ?? 0) / maxAng) * 16;
    curvePts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  const mAngle = modelPose?.angleRad ?? 0;
  const mBobX = pivotX + rodPx * Math.sin(mAngle);
  const mBobY = pivotY + rodPx * Math.cos(mAngle);

  return (
    <svg
      viewBox="0 0 320 180"
      width="100%"
      role="img"
      aria-label="Pendulum Motion Twin"
      style={{ display: "block", height: "auto" }}
    >
      {/* Pivot beam */}
      <line x1="70" y1={pivotY} x2="250" y2={pivotY} stroke="#6c5299" strokeWidth="3" strokeLinecap="round" />
      <circle cx={pivotX} cy={pivotY} r="3.5" fill="#00ffff" />

      {/* Bob arc trail */}
      {trailPts.length > 1 && (
        <polyline
          points={trailPts.join(" ")}
          fill="none"
          stroke="rgba(0, 255, 255, 0.32)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}

      {/* Faint theory ghost ("Model") */}
      {showModel && track.hasMotion && modelPose && (
        <g opacity="0.45">
          <line
            x1={pivotX}
            y1={pivotY}
            x2={mBobX}
            y2={mBobY}
            stroke="#ffe066"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <circle cx={mBobX} cy={mBobY} r="9" fill="none" stroke="#ffe066" strokeWidth="1.5" strokeDasharray="3 2" />
          <text x={mBobX + 12} y={mBobY + 3} fill="#ffe066" fontSize="9">
            Model
          </text>
        </g>
      )}

      {/* Reconstructed pendulum */}
      <line x1={pivotX} y1={pivotY} x2={bobX} y2={bobY} stroke="#00ffff" strokeWidth="2.5" />
      <rect
        x={bobX - 8}
        y={bobY - 12}
        width="16"
        height="24"
        rx="3"
        fill="#1b0b33"
        stroke="#00ffff"
        strokeWidth="2"
        transform={`rotate(${((-angle * 180) / Math.PI).toFixed(1)} ${bobX} ${bobY})`}
      />

      {/* Labels */}
      <text x="12" y="34" fill="#b4a9d6" fontSize="10" fontFamily="monospace">
        L = {lengthM.toFixed(2)} m
      </text>
      <text x="12" y="48" fill="#00ffff" fontSize="10" fontFamily="monospace">
        θ = {((angle * 180) / Math.PI).toFixed(1)}°
      </text>

      {/* Angle-over-time strip */}
      <line x1="16" y1="152" x2="304" y2="152" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      {curvePts.length > 1 && (
        <polyline points={curvePts.join(" ")} fill="none" stroke="#00ffff" strokeWidth="1.4" opacity="0.85" />
      )}
      {frames.length > 1 && (
        <circle
          cx={16 + (currentIndex / Math.max(1, frames.length - 1)) * 288}
          cy={152 - (angle / maxAng) * 16}
          r="3.2"
          fill="#ff00ff"
        />
      )}
    </svg>
  );
}
