import type { TwinPose, TwinTrack } from "../types.js";

interface CoupledViewProps {
  readonly track: TwinTrack;
  readonly currentPose: TwinPose;
  readonly modelPose: TwinPose | null;
  readonly showModel: boolean;
}

export function CoupledView({ track, currentPose, modelPose, showModel }: CoupledViewProps) {
  const aMax = Math.max(0.05, Number(track.meta?.aMax ?? 0.2));
  const ang1 = currentPose.angleRad ?? 0;
  const partnerAmp = modelPose?.partnerAmplitude ?? currentPose.partnerAmplitude ?? 0;
  const phase = (currentPose.tMs / 1000) * 3.5;
  const ang2 = partnerAmp * Math.sin(phase);

  const rod = 76;
  const x1 = 100 + rod * Math.sin(ang1);
  const y1 = 22 + rod * Math.cos(ang1);
  const x2 = 220 + rod * Math.sin(ang2);
  const y2 = 22 + rod * Math.cos(ang2);

  return (
    <svg viewBox="0 0 320 180" width="100%" role="img" aria-label="Coupled Pendulums Motion Twin" style={{ display: "block", height: "auto" }}>
      <line x1="60" y1="22" x2="260" y2="22" stroke="#6c5299" strokeWidth="3" />
      <line x1="100" y1="22" x2={x1} y2={y1} stroke="#00ffff" strokeWidth="2.5" />
      <circle cx={x1} cy={y1} r="10" fill="#1b0b33" stroke="#00ffff" strokeWidth="2" />
      <text x="72" y="132" fill="#00ffff" fontSize="10">Measured</text>

      {showModel && (
        <g opacity="0.65">
          <line x1="220" y1="22" x2={x2} y2={y2} stroke="#ffe066" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx={x2} cy={y2} r="10" fill="none" stroke="#ffe066" strokeWidth="2" strokeDasharray="3 2" />
          <text x="196" y="132" fill="#ffe066" fontSize="10">Model (√(Aₘ²−A²))</text>
        </g>
      )}

      {/* Energy bar */}
      <rect x="40" y="152" width={((currentPose.amplitude ?? 0) / aMax) * 110} height="8" rx="3" fill="#00ffff" />
      <rect x="170" y="152" width={(partnerAmp / aMax) * 110} height="8" rx="3" fill="#ffe066" opacity="0.7" />
    </svg>
  );
}
