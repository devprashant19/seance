import { useEffect, useRef, useState } from "react";
import { DEMO_SPECS, getDemoFrameState } from "./demo-frames.js";

const CYAN = "#00ffff";
const PINK = "#ff00ff";
const GREEN = "#00ff99";
const YELLOW = "#ffff00";
const DIM = "#6a4c9c";
const MUTED = "#b4a9d6";

function PhoneBody({
  x,
  y,
  w = 22,
  h = 40,
  rotate = 0,
  chip = false,
  glow = false,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  rotate?: number;
  chip?: boolean;
  glow?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={4}
        fill="#1a0830"
        stroke={glow ? YELLOW : CYAN}
        strokeWidth={glow ? 2 : 1.5}
      />
      <rect
        x={-w / 2 + 3}
        y={-h / 2 + 5}
        width={w - 6}
        height={h - 10}
        rx={1.5}
        fill="#290f4d"
      />
      {chip && (
        <rect
          x={-w / 2 + 5}
          y={-h / 2 + 7}
          width={5}
          height={5}
          rx={1}
          fill={YELLOW}
        />
      )}
    </g>
  );
}

function renderScene(experimentId: string, t: number, stepIdx: number) {
  switch (experimentId) {
    case "spin-find-chip": {
      const omega = t < 0.22 ? 0 : t < 0.48 ? ((t - 0.22) / 0.26) * 1.4 : 1.4;
      const angle = t < 0.22 ? 0 : (t - 0.22) * 1080 * (0.5 + 0.5 * omega);
      const showVec = t >= 0.45;
      const rad = ((angle - 45) * Math.PI) / 180;
      const vecX = 160 + Math.cos(rad) * 42;
      const vecY = 92 + Math.sin(rad) * 26;
      return (
        <>
          <ellipse cx={160} cy={112} rx={118} ry={34} fill="#140726" stroke={DIM} strokeWidth={1.5} />
          <line x1={160} y1={72} x2={160} y2={112} stroke={DIM} strokeDasharray="3 2" />
          <circle cx={160} cy={92} r={3} fill={MUTED} />
          <PhoneBody x={160} y={92} w={52} h={30} rotate={angle} chip glow={stepIdx >= 2} />
          {showVec && (
            <>
              <line x1={160} y1={92} x2={vecX} y2={vecY} stroke={YELLOW} strokeWidth={2} markerEnd="url(#demo-arrow)" />
              <text x={vecX + 6} y={vecY - 4} fill={YELLOW} fontSize={10} fontFamily="monospace">a_c = ω²r</text>
            </>
          )}
          <text x={24} y={28} fill={CYAN} fontSize={10} fontFamily="monospace">ω = {omega.toFixed(1)}× spin</text>
          {stepIdx === 3 && (
            <text x={24} y={162} fill={GREEN} fontSize={10} fontFamily="monospace">✓ Chip radius r solved from centrifugal slope</text>
          )}
        </>
      );
    }

    case "pendulum-g": {
      const maxTheta = 24;
      let thetaDeg = 0;
      if (t < 0.22) thetaDeg = 0;
      else if (t < 0.42) thetaDeg = ((t - 0.22) / 0.2) * maxTheta;
      else thetaDeg = maxTheta * Math.cos((t - 0.42) * Math.PI * 6.5);
      const rad = (thetaDeg * Math.PI) / 180;
      const L = 104;
      const px = 160;
      const py = 18;
      const bx = px + Math.sin(rad) * L;
      const by = py + Math.cos(rad) * L;
      const nearCenter = Math.abs(thetaDeg) < 3.5 && t >= 0.42;
      return (
        <>
          <line x1={90} y1={py} x2={230} y2={py} stroke={DIM} strokeWidth={4} strokeLinecap="round" />
          <line x1={px} y1={py} x2={px} y2={py + L + 16} stroke={DIM} strokeDasharray="3 3" />
          <path d={`M ${px - 42} ${py + L - 6} A 104 104 0 0 0 ${px + 42} ${py + L - 6}`} fill="none" stroke="rgba(0,255,255,0.22)" strokeDasharray="3 3" />
          <line x1={px} y1={py} x2={bx} y2={by} stroke={CYAN} strokeWidth={1.8} />
          <PhoneBody x={bx} y={by} w={20} h={34} rotate={-thetaDeg} glow={nearCenter} />
          <text x={(px + bx) / 2 + 10} y={(py + by) / 2} fill={YELLOW} fontSize={11} fontFamily="monospace">L</text>
          {nearCenter && (
            <circle cx={px} cy={py + L} r={16} fill="none" stroke={GREEN} strokeWidth={2} opacity={0.8} />
          )}
          <text x={20} y={36} fill={MUTED} fontSize={10} fontFamily="monospace">θ = {thetaDeg.toFixed(1)}°</text>
          {stepIdx === 3 && (
            <text x={20} y={166} fill={GREEN} fontSize={10} fontFamily="monospace">✓ T_full → g = 4π²L / T²</text>
          )}
        </>
      );
    }

    case "free-fall": {
      const startY = 34;
      const cushionY = 140;
      let y = startY;
      let stateTag = "1.0 g (held)";
      let isImpact = false;
      if (t < 0.45) {
        y = startY;
      } else if (t < 0.72) {
        const u = (t - 0.45) / 0.27;
        y = startY + (cushionY - startY - 12) * (u * u);
        stateTag = "~0.0 g (weightless!)";
      } else {
        const u = (t - 0.72) / 0.28;
        const bounce = Math.sin(u * Math.PI * 2) * Math.exp(-u * 4) * 10;
        y = cushionY - 12 - Math.abs(bounce);
        stateTag = u < 0.3 ? "IMPACT SPIKE!" : "At rest (1.0 g)";
        isImpact = u < 0.3;
      }
      return (
        <>
          {/* Height caliper */}
          <line x1={238} y1={startY} x2={238} y2={cushionY} stroke={DIM} strokeWidth={1.5} />
          <line x1={232} y1={startY} x2={244} y2={startY} stroke={DIM} strokeWidth={1.5} />
          <line x1={232} y1={cushionY} x2={244} y2={cushionY} stroke={DIM} strokeWidth={1.5} />
          <text x={248} y={90} fill={YELLOW} fontSize={11} fontFamily="monospace">h</text>
          {/* Cushion */}
          <rect x={100} y={cushionY - (isImpact ? -2 : 0)} width={120} height={22} rx={11} fill="#2a1647" stroke={isImpact ? PINK : DIM} strokeWidth={1.8} />
          <text x={135} y={cushionY + 15} fill={MUTED} fontSize={9} fontFamily="monospace">cushion</text>
          {/* Falling phone */}
          <PhoneBody x={160} y={y} w={40} h={18} glow={t >= 0.45 && t < 0.72} />
          <text x={20} y={40} fill={t >= 0.45 && t < 0.72 ? GREEN : CYAN} fontSize={10} fontFamily="monospace">{stateTag}</text>
          {stepIdx === 3 && (
            <text x={20} y={166} fill={GREEN} fontSize={10} fontFamily="monospace">✓ h = ½ g Δt²</text>
          )}
        </>
      );
    }

    case "singing-ruler": {
      const amp = t < 0.45 ? 0 : Math.exp(-(t - 0.45) * 4.2) * 20 * Math.sin((t - 0.45) * Math.PI * 24);
      const tipY = 86 + amp;
      return (
        <>
          {/* Table */}
          <rect x={24} y={92} width={120} height={58} fill="#140726" stroke={DIM} strokeWidth={1.5} />
          {/* Clamp */}
          <rect x={92} y={70} width={38} height={14} rx={2} fill="#3d2466" stroke={CYAN} strokeWidth={1.2} />
          <text x={94} y={64} fill={MUTED} fontSize={9} fontFamily="monospace">clamp</text>
          {/* Bending ruler */}
          <path
            d={`M 48 86 L 144 86 Q 210 86 276 ${tipY}`}
            fill="none"
            stroke={CYAN}
            strokeWidth={6}
            strokeLinecap="round"
          />
          {/* Overhang dimension */}
          <line x1={144} y1={124} x2={276} y2={124} stroke={YELLOW} strokeWidth={1.2} />
          <text x={196} y={137} fill={YELLOW} fontSize={10} fontFamily="monospace">overhang L</text>
          {/* Acoustic ripples when ringing */}
          {t >= 0.45 && (
            <>
              <circle cx={276} cy={tipY} r={12 + ((t * 100) % 24)} fill="none" stroke={PINK} strokeWidth={1.3} opacity={Math.max(0, 1 - (t - 0.45) * 1.8)} />
              <text x={225} y={40} fill={PINK} fontSize={11} fontFamily="monospace">♪ f₁ ring</text>
            </>
          )}
        </>
      );
    }

    case "coupled-pendulums": {
      const beat = t < 0.42 ? 0 : (t - 0.42) / 0.58;
      const env1 = t < 0.22 ? 0 : t < 0.42 ? (t - 0.22) / 0.2 : Math.cos(beat * Math.PI * 1.0);
      const env2 = t < 0.42 ? 0 : Math.sin(beat * Math.PI * 1.0);
      const carrier = t < 0.42 ? 1 : Math.cos((t - 0.42) * Math.PI * 10);
      const a1 = 20 * env1 * carrier;
      const a2 = 20 * env2 * carrier;
      const L = 96;
      const x1 = 115 + Math.sin((a1 * Math.PI) / 180) * L;
      const y1 = 22 + Math.cos((a1 * Math.PI) / 180) * L;
      const x2 = 205 + Math.sin((a2 * Math.PI) / 180) * L;
      const y2 = 22 + Math.cos((a2 * Math.PI) / 180) * L;
      return (
        <>
          <line x1={70} y1={22} x2={250} y2={22} stroke={DIM} strokeWidth={4} strokeLinecap="round" />
          <line x1={115} y1={22} x2={x1} y2={y1} stroke={CYAN} strokeWidth={1.6} />
          <line x1={205} y1={22} x2={x2} y2={y2} stroke={GREEN} strokeWidth={1.6} />
          <path d={`M ${(115 + x1) / 2} ${(22 + y1) / 2} Q 160 84 ${(205 + x2) / 2} ${(22 + y2) / 2}`} fill="none" stroke={YELLOW} strokeDasharray="3 2" strokeWidth={1.5} />
          <PhoneBody x={x1} y={y1} w={18} h={30} rotate={-a1} glow={Math.abs(env1) > 0.6} />
          <circle cx={x2} cy={y2} r={10} fill="#1f0a35" stroke={GREEN} strokeWidth={1.8} />
          <text x={135} y={98} fill={YELLOW} fontSize={9} fontFamily="monospace">slack cord</text>
          <text x={20} y={162} fill={CYAN} fontSize={10} fontFamily="monospace">Bob 1: {Math.round(Math.abs(env1) * 100)}%</text>
          <text x={210} y={162} fill={GREEN} fontSize={10} fontFamily="monospace">Bob 2: {Math.round(Math.abs(env2) * 100)}%</text>
        </>
      );
    }

    case "board-modes": {
      const tapDrop = t >= 0.42 && t < 0.52 ? Math.sin(((t - 0.42) / 0.1) * Math.PI) * 18 : 0;
      const ring = t < 0.48 ? 0 : Math.exp(-(t - 0.48) * 3.5) * 10 * Math.sin((t - 0.48) * Math.PI * 22);
      return (
        <>
          {/* Supports */}
          <rect x={60} y={102} width={22} height={42} fill="#2a1647" stroke={DIM} />
          <rect x={238} y={102} width={22} height={42} fill="#2a1647" stroke={DIM} />
          {/* Bending plank */}
          <path
            d={`M 36 96 Q 160 ${96 + ring} 284 96`}
            fill="none"
            stroke="#c9935b"
            strokeWidth={9}
            strokeLinecap="round"
          />
          <PhoneBody x={160} y={84 + ring * 0.5} w={36} h={14} glow={Math.abs(ring) > 2} />
          {/* Tap arrow */}
          <line x1={208} y1={32 + tapDrop} x2={208} y2={62 + tapDrop} stroke={YELLOW} strokeWidth={2} markerEnd="url(#demo-arrow)" />
          <text x={216} y={48} fill={YELLOW} fontSize={10} fontFamily="monospace">knuckle tap</text>
          {t >= 0.48 && (
            <text x={26} y={162} fill={GREEN} fontSize={10} fontFamily="monospace">Ringing mode f₁ → FFT peak</text>
          )}
        </>
      );
    }

    case "gate-period": {
      const theta = t < 0.45 ? -22 : 24 * Math.cos((t - 0.45) * Math.PI * 6);
      const rad = (theta * Math.PI) / 180;
      const bx = 110 + Math.sin(rad) * 86;
      const by = 18 + Math.cos(rad) * 86;
      const inGate = Math.abs(bx - 110) < 12 && t >= 0.45;
      return (
        <>
          <line x1={60} y1={18} x2={160} y2={18} stroke={DIM} strokeWidth={3} />
          <line x1={110} y1={18} x2={bx} y2={by} stroke={CYAN} strokeWidth={1.6} />
          <circle cx={bx} cy={by} r={9} fill={inGate ? YELLOW : "#2a0a4a"} stroke={CYAN} strokeWidth={1.8} />
          {/* Gate 1 ROI */}
          <rect x={96} y={90} width={28} height={28} fill={inGate ? "rgba(255,255,0,0.22)" : "none"} stroke={YELLOW} strokeDasharray="3 2" strokeWidth={1.6} />
          <text x={88} y={134} fill={YELLOW} fontSize={9} fontFamily="monospace">Gate 1</text>
          {/* Webcam */}
          <rect x={212} y={76} width={76} height={50} rx={4} fill="#140726" stroke={CYAN} strokeWidth={1.5} />
          <circle cx={250} cy={84} r={3} fill={YELLOW} />
          <text x={225} y={108} fill={MUTED} fontSize={9} fontFamily="monospace">webcam</text>
          <line x1={248} y1={84} x2={124} y2={104} stroke={DIM} strokeDasharray="3 3" />
          <text x={180} y={40} fill={inGate ? GREEN : MUTED} fontSize={10} fontFamily="monospace">
            {inGate ? "CROSSING DETECTED!" : "i → i+2 = 1 period"}
          </text>
        </>
      );
    }

    case "gate-speed": {
      const ballX = t < 0.45 ? 42 : 42 + ((t - 0.45) / 0.55) * 236;
      const inG1 = Math.abs(ballX - 110) < 14;
      const inG2 = Math.abs(ballX - 210) < 14;
      return (
        <>
          <line x1={20} y1={116} x2={300} y2={116} stroke={DIM} strokeWidth={2} />
          <rect x={96} y={74} width={28} height={40} fill={inG1 ? "rgba(0,255,255,0.2)" : "none"} stroke={CYAN} strokeDasharray="3 2" strokeWidth={1.6} />
          <rect x={196} y={74} width={28} height={40} fill={inG2 ? "rgba(0,255,153,0.2)" : "none"} stroke={GREEN} strokeDasharray="3 2" strokeWidth={1.6} />
          <text x={92} y={66} fill={CYAN} fontSize={9} fontFamily="monospace">Gate 1</text>
          <text x={192} y={66} fill={GREEN} fontSize={9} fontFamily="monospace">Gate 2</text>
          <circle cx={ballX} cy={104} r={10} fill="#3d2466" stroke={inG1 || inG2 ? YELLOW : CYAN} strokeWidth={2} />
          {/* Distance d caliper */}
          <line x1={110} y1={138} x2={210} y2={138} stroke={YELLOW} strokeWidth={1.5} />
          <line x1={110} y1={132} x2={110} y2={144} stroke={YELLOW} strokeWidth={1.5} />
          <line x1={210} y1={132} x2={210} y2={144} stroke={YELLOW} strokeWidth={1.5} />
          <text x={152} y={154} fill={YELLOW} fontSize={10} fontFamily="monospace">d</text>
          <text x={24} y={32} fill={inG1 ? CYAN : inG2 ? GREEN : MUTED} fontSize={10} fontFamily="monospace">
            {inG1 ? "t₁ triggered!" : inG2 ? "t₂ triggered → v = d/Δt" : "Roll object cleanly"}
          </text>
        </>
      );
    }

    case "gate-rpm":
    default: {
      const rot = t < 0.45 ? 0 : (t - 0.45) * 1440;
      const mod = ((rot % 120) + 120) % 120;
      const bladeHit = t >= 0.45 && (mod < 16 || mod > 104);
      return (
        <>
          <circle cx={112} cy={88} r={52} fill="none" stroke={DIM} strokeDasharray="4 4" />
          {[0, 120, 240].map((a) => (
            <ellipse
              key={a}
              cx={112}
              cy={56}
              rx={10}
              ry={28}
              fill="#2a0a4a"
              stroke={CYAN}
              strokeWidth={1.6}
              transform={`rotate(${a + rot} 112 88)`}
            />
          ))}
          <circle cx={112} cy={88} r={6} fill={CYAN} />
          {/* Optical Gate ROI */}
          <rect x={98} y={24} width={28} height={28} fill={bladeHit ? "rgba(255,255,0,0.28)" : "none"} stroke={YELLOW} strokeDasharray="3 2" strokeWidth={1.6} />
          <text x={132} y={36} fill={YELLOW} fontSize={9} fontFamily="monospace">Gate</text>
          {/* Webcam */}
          <rect x={214} y={66} width={76} height={48} rx={4} fill="#140726" stroke={CYAN} strokeWidth={1.5} />
          <circle cx={252} cy={74} r={3} fill={YELLOW} />
          <text x={226} y={96} fill={MUTED} fontSize={9} fontFamily="monospace">webcam</text>
          <text x={182} y={148} fill={bladeHit ? GREEN : MUTED} fontSize={10} fontFamily="monospace">
            {bladeHit ? "BLADE PULSE!" : "RPM = 60·f / N"}
          </text>
        </>
      );
    }
  }
}

export interface DemoAnimatorProps {
  readonly experimentId: string;
  /** Optional external playback state when synchronized with ReplayController. */
  readonly externalPlaying?: boolean;
  readonly externalProgress?: number;
  readonly speed?: number;
}

export function DemoAnimator({
  experimentId,
  externalPlaying,
  externalProgress,
  speed = 1,
}: DemoAnimatorProps) {
  const spec = DEMO_SPECS[experimentId];
  const [playing, setPlaying] = useState(() => {
    if (typeof window === "undefined") return true;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  const isControlled = externalProgress !== undefined;
  const effectivePlaying = isControlled ? Boolean(externalPlaying) : playing;
  const effectiveProgress = isControlled ? externalProgress : progress;

  useEffect(() => {
    if (isControlled || !effectivePlaying || !spec) {
      lastTsRef.current = null;
      return;
    }

    const tick = (ts: number) => {
      if (lastTsRef.current !== null) {
        const dt = ts - lastTsRef.current;
        const delta = (dt * speed) / spec.durationMs;
        setProgress((prev) => (prev + delta) % 1);
      }
      lastTsRef.current = ts;
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
    };
  }, [isControlled, effectivePlaying, spec, speed]);

  useEffect(() => {
    setProgress(0);
  }, [experimentId]);

  if (!spec) return null;

  const frameState = getDemoFrameState(experimentId, effectiveProgress);
  if (!frameState) return null;

  return (
    <div style={{ marginTop: 8 }}>
      <div
        style={{
          background: "#090312",
          border: "1px solid rgba(0, 255, 255, 0.25)",
          borderRadius: 8,
          overflow: "hidden",
        }}
      >
        <svg
          viewBox="0 0 320 175"
          width="100%"
          role="img"
          aria-label={`Animated demonstration for ${experimentId}`}
          style={{ display: "block", height: "auto", maxHeight: 220 }}
        >
          <defs>
            <marker id="demo-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill={YELLOW} />
            </marker>
          </defs>
          {renderScene(experimentId, effectiveProgress, frameState.activeStepIndex)}
        </svg>

        {/* Active phase caption + sensor hint */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
            padding: "8px 12px",
            background: "rgba(20, 7, 38, 0.9)",
            borderTop: "1px solid rgba(0, 255, 255, 0.16)",
            fontSize: 12,
          }}
        >
          <span style={{ color: "#eee8ff" }}>
            <strong style={{ color: CYAN }}>Step {frameState.activeKeyframe.step}:</strong>{" "}
            {frameState.activeKeyframe.caption}
          </span>
          <span style={{ color: GREEN, fontFamily: "monospace", fontSize: 11 }}>
            {frameState.activeKeyframe.sensorHint}
          </span>
        </div>
      </div>

      {/* Controls: Play/Pause + Scrubber + Step jump buttons */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginTop: 10,
          flexWrap: "wrap",
        }}
      >
        {!isControlled && (
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            style={{
              padding: "4px 12px",
              background: playing ? "#2d1b4e" : "#0a2a35",
              border: "1px solid #00ffff",
              color: "#00ffff",
              borderRadius: 4,
              cursor: "pointer",
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            {playing ? "⏸ Pause Demo" : "▶ Play Demo"}
          </button>
        )}

        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(effectiveProgress * 100)}
          disabled={isControlled}
          aria-label="Demo animation timeline"
          onChange={(e) => {
            setPlaying(false);
            setProgress(Number(e.target.value) / 100);
          }}
          style={{ flex: 1, minWidth: 60, maxWidth: "100%", cursor: isControlled ? "default" : "pointer" }}
        />
      </div>

      {/* Clickable Keyframe Step Pills */}
      <div
        role="group"
        aria-label="Demo steps"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
          gap: 6,
          marginTop: 8,
          minWidth: 0,
        }}
      >
        {spec.keyframes.map((kf, idx) => {
          const active = idx === frameState.activeStepIndex;
          return (
            <button
              key={kf.step}
              type="button"
              onClick={() => {
                if (!isControlled) {
                  setPlaying(false);
                  setProgress(kf.tStart + (kf.tEnd - kf.tStart) * 0.45);
                }
              }}
              style={{
                textAlign: "left",
                padding: "6px 8px",
                background: active ? "rgba(0, 255, 255, 0.14)" : "rgba(255, 255, 255, 0.03)",
                border: active ? "1px solid #00ffff" : "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: 4,
                color: active ? "#ffffff" : "#b4a9d6",
                cursor: isControlled ? "default" : "pointer",
                fontSize: 11,
              }}
            >
              <div style={{ fontWeight: 700, color: active ? CYAN : "#e6e0ff" }}>
                {kf.step}. {kf.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* Physical Reference Markers */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
        {spec.references.map((ref) => (
          <span
            key={ref.id}
            title={ref.valueHint}
            style={{
              fontSize: 10,
              padding: "2px 8px",
              borderRadius: 10,
              background: "rgba(255, 255, 0, 0.08)",
              border: "1px solid rgba(255, 255, 0, 0.25)",
              color: "#ffe066",
            }}
          >
            {ref.label}: {ref.valueHint}
          </span>
        ))}
      </div>
    </div>
  );
}
