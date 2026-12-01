import type { TwinPose, TwinTrack } from "../types.js";

interface ModeShapeViewProps {
  readonly track: TwinTrack;
  readonly currentPose: TwinPose;
  readonly showModel: boolean;
}

export function ModeShapeView({ track, currentPose, showModel }: ModeShapeViewProps) {
  const amp = currentPose.amplitude ?? 0;
  const peakHz = Number(track.meta?.peakHz ?? 0);
  const isCantilever = track.kind === "singing-ruler";
  const ratios = isCantilever ? [1.0, 6.27, 17.55] : [1.0, 2.76, 5.4];

  const pts: string[] = [];
  for (let i = 0; i <= 32; i++) {
    const u = i / 32;
    const x = 36 + u * 248;
    const shape = isCantilever ? u * u : Math.sin(Math.PI * u);
    const y = 74 - amp * 34 * shape;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return (
    <svg viewBox="0 0 320 180" width="100%" role="img" aria-label="Mode Shape Motion Twin" style={{ display: "block", height: "auto" }}>
      {/* Reference axis */}
      <line x1="36" y1="74" x2="284" y2="74" stroke="rgba(255,255,255,0.16)" strokeDasharray="3 3" />
      {isCantilever && <rect x="24" y="54" width="12" height="40" fill="#6c5299" />}

      {/* Bending mode */}
      <polyline points={pts.join(" ")} fill="none" stroke="#00ffff" strokeWidth="3" strokeLinecap="round" />

      <text x="12" y="24" fill="#00ffff" fontSize="11" fontFamily="monospace">
        f₁ = {peakHz.toFixed(1)} Hz
      </text>

      {/* Faint theory frequency ratio ticks */}
      {showModel && (
        <g opacity="0.75">
          <line x1="20" y1="146" x2="300" y2="146" stroke="rgba(255,224,102,0.3)" />
          {ratios.map((r, i) => {
            const x = 28 + Math.min(1, r / ratios[ratios.length - 1]!) * 260;
            return (
              <g key={i}>
                <line x1={x} y1="136" x2={x} y2="156" stroke="#ffe066" strokeWidth="1.5" strokeDasharray="3 2" />
                <text x={x - 10} y="170" fill="#ffe066" fontSize="9">
                  {r.toFixed(2)}×
                </text>
              </g>
            );
          })}
          <text x="20" y="128" fill="#ffe066" fontSize="9">
            Model: theory mode ratios
          </text>
        </g>
      )}
    </svg>
  );
}
