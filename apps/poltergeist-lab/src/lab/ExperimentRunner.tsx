import { useState, useCallback, useRef, useEffect } from "react";
import type { ExperimentDefinition } from "./registry.js";
import { judge } from "../oracle/judge.js";
import type { Verdict, TraceStats, BudgetTerm, ExperimentResult } from "../oracle/types.js";
import { InputsForm } from "./InputsForm.js";
import { LiveChart } from "./LiveChart.js";
import { MotionTwin } from "./twin/MotionTwin.js";
import { OraclePanel } from "./OraclePanel.js";
import { UncertaintyBudget } from "./UncertaintyBudget.js";
import { ExportMenu } from "./ExportMenu.js";
import { NotebookView } from "../features/notebook/index.js";
import { diagnoseDiscrepancies, type SpiritDiagnosis } from "../oracle/explain.js";
import { AskTheSpiritModal } from "../oracle/AskTheSpiritModal.js";
import { computeTimingStats, decodeTrace } from "seance-core";
import { useLiveRoom, useLiveBatches } from "../live/LiveRoom.js";
import { HowTo } from "./HowTo.js";
import { GUIDES } from "./guides.js";
import { Link } from "react-router-dom";
import { toTimeSamples } from "seance-core/transports/phone-bridge";
import type { ReplayPlayState } from "../replay/ReplayController.js";

export interface ReplayProps {
  readonly trace: Record<string, unknown>;
  readonly playState: ReplayPlayState;
  readonly speed: number;
  readonly onPlayStateChange: (state: ReplayPlayState) => void;
}

type LiveStatus = "connecting" | "waiting-phone" | "live" | "error";

type RunnerState = "SETUP" | "READY_CHECK" | "RECORDING" | "ANALYZING" | "RESULT" | "ERROR";

const DEFAULT_RECORD_MS = 10_000;

interface ChannelBuffer {
  name: string;
  unit: string;
  samples: { t: number; v: readonly number[] }[];
}

export function ExperimentRunner({
  experiment,
  replay,
}: {
  experiment: ExperimentDefinition;
  replay?: ReplayProps;
}) {
  const [state, setState] = useState<RunnerState>("SETUP");
  /** Where this experiment's data comes from: only phone experiments can record here. */
  const source = GUIDES[experiment.id]?.source ?? "phone";
  const [inputs, setInputs] = useState<Record<string, number>>({});
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [expResult, setExpResult] = useState<ExperimentResult | null>(null);
  const [expStats, setExpStats] = useState<TraceStats | null>(null);
  const [budget, setBudget] = useState<readonly BudgetTerm[]>([]);
  const [chartData, setChartData] = useState<{ t: number; v: number }[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [showNotebook, setShowNotebook] = useState(false);
  const [showSpirit, setShowSpirit] = useState(false);
  const [diagnoses, setDiagnoses] = useState<readonly SpiritDiagnosis[]>([]);
  const [progress, setProgress] = useState(0);
  const channelsRef = useRef<Map<string, ChannelBuffer>>(new Map());
  const room = useLiveRoom();
  const liveStatus: LiveStatus =
    room.status === "error" ? "error"
    : room.status !== "ready" ? "connecting"
    : room.phones.length > 0 ? "live"
    : "waiting-phone";
  const recordingRef = useRef(false);
  useEffect(() => {
    recordingRef.current = state === "RECORDING";
  }, [state]);

  // Live phone data from the app-wide séance room: buffer every batch while recording.
  useLiveBatches((_peerId, batch) => {
    if (!recordingRef.current) return;
    for (const name of experiment.channels) {
      const ch = batch.channels[name];
      const buf = channelsRef.current.get(name);
      if (ch && buf) buf.samples.push(...toTimeSamples(ch));
    }
    const chartChannel = experiment.channels[0];
    const shown = chartChannel ? batch.channels[chartChannel] : undefined;
    if (shown && shown.t.length > 0) {
      const points = toTimeSamples(shown).map((s) => ({ t: s.t, v: Math.hypot(...s.v) }));
      setChartData((prev) => [...prev, ...points].slice(-600));
    }
  });
  const recordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const replayCursorRef = useRef(0);

  // Sync replay state from ReplayController (Play / Pause / Speed / Skip to Verdict)
  useEffect(() => {
    if (!replay) return;

    // Extract inputs from trace metadata or fall back to experiment defaults
    const traceInputs: Record<string, number> = {};
    for (const spec of experiment.inputs) {
      traceInputs[spec.key] = spec.defaultValue;
    }
    const rawInputs = replay.trace["inputs"] as Record<string, unknown> | undefined;
    if (rawInputs && typeof rawInputs === "object") {
      for (const [k, v] of Object.entries(rawInputs)) {
        if (typeof v === "number") traceInputs[k] = v;
        else if (v && typeof v === "object" && "value" in v && typeof (v as { value: unknown }).value === "number") {
          traceInputs[k] = (v as { value: number }).value;
        }
      }
    }

    let decoded: ReturnType<typeof decodeTrace>;
    try {
      decoded = decodeTrace(replay.trace);
    } catch {
      setErrorMsg("Could not decode replay trace.");
      setState("ERROR");
      return;
    }

    const buildChannelSamples = (chId: string) => {
      const ch = decoded.channels.find((c) => c.id === chId)
        ?? (chId === "accelG" ? decoded.channels.find((c) => c.id === "accel") : undefined)
        ?? (chId === "accel" ? decoded.channels.find((c) => c.id === "accelG") : undefined);
      if (!ch) return [];
      const samples: { t: number; v: readonly number[] }[] = [];
      for (let i = 0; i < ch.t.length; i++) {
        samples.push({
          t: ch.t[i]!,
          v: ch.data.map((axis) => axis[i] ?? 0),
        });
      }
      return samples;
    };

    if (replay.playState === "ready") {
      replayCursorRef.current = 0;
      channelsRef.current = new Map();
      setChartData([]);
      setProgress(0);
      setVerdict(null);
      setState("SETUP");
      return;
    }

    if (replay.playState === "done") {
      setInputs(traceInputs);
      channelsRef.current = new Map();
      for (const chId of experiment.channels) {
        channelsRef.current.set(chId, {
          name: chId,
          unit: "SI",
          samples: buildChannelSamples(chId),
        });
      }
      setProgress(1);
      setState("ANALYZING");
      return;
    }

    if (replay.playState === "paused") {
      return;
    }

    // playing
    setInputs(traceInputs);
    setState("RECORDING");
    if (replayCursorRef.current === 0) {
      channelsRef.current = new Map();
      for (const chId of experiment.channels) {
        channelsRef.current.set(chId, { name: chId, unit: "SI", samples: [] });
      }
      setChartData([]);
    }

    const allByChannel = new Map<string, { t: number; v: readonly number[] }[]>();
    let maxLen = 0;
    for (const chId of experiment.channels) {
      const s = buildChannelSamples(chId);
      allByChannel.set(chId, s);
      if (s.length > maxLen) maxLen = s.length;
    }

    if (maxLen === 0) {
      replay.onPlayStateChange("done");
      return;
    }

    const primaryId = experiment.channels[0] ?? "";
    const chunkSize = Math.max(1, Math.round(4 * replay.speed));
    const timer = setInterval(() => {
      const start = replayCursorRef.current;
      const end = Math.min(maxLen, start + chunkSize);
      for (const chId of experiment.channels) {
        const all = allByChannel.get(chId) ?? [];
        const buf = channelsRef.current.get(chId);
        if (buf && start < all.length) {
          buf.samples.push(...all.slice(start, Math.min(end, all.length)));
        }
      }
      const primarySlice = (allByChannel.get(primaryId) ?? []).slice(start, end);
      if (primarySlice.length > 0) {
        const pts = primarySlice.map((s) => ({ t: s.t, v: Math.hypot(...s.v) }));
        setChartData((prev) => [...prev, ...pts].slice(-600));
      }
      replayCursorRef.current = end;
      setProgress(end / maxLen);
      if (end >= maxLen) {
        clearInterval(timer);
        replay.onPlayStateChange("done");
      }
    }, 40);

    return () => clearInterval(timer);
  }, [replay, experiment]);

  const handleInputsSubmit = useCallback((vals: Record<string, number>) => {
    setInputs(vals);
    setState("READY_CHECK");
  }, []);

  const recordMs = (experiment.recordSeconds ?? DEFAULT_RECORD_MS / 1000) * 1000;

  const handleStartRecording = useCallback(() => {
    setState("RECORDING");
    channelsRef.current = new Map();
    for (const ch of experiment.channels) {
      channelsRef.current.set(ch, { name: ch, unit: "SI", samples: [] });
    }
    setChartData([]);
    setProgress(0);

    const startTime = Date.now();
    const progressInterval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      setProgress(Math.min(elapsed / recordMs, 1));
    }, 100);

    recordTimerRef.current = setTimeout(() => {
      clearInterval(progressInterval);
      setProgress(1);
      setState("ANALYZING");
    }, recordMs);

    return () => {
      clearInterval(progressInterval);
      if (recordTimerRef.current) clearTimeout(recordTimerRef.current);
    };
  }, [experiment.channels, recordMs]);

  useEffect(() => {
    if (state !== "ANALYZING") return;

    try {
      const channelData: Record<string, readonly { t: number; v: readonly number[] }[]> = {};
      for (const [name, buf] of channelsRef.current) {
        channelData[name] = buf.samples;
      }

      const primary = channelData[experiment.channels[0] ?? ""] ?? [];
      if (primary.length < 10) {
        throw new Error(
          primary.length === 0
            ? "No phone data arrived during recording. Keep the phone's join page open with the screen on, then try again."
            : `Only ${primary.length} samples arrived — too few to analyse. Keep the phone screen on and retry.`,
        );
      }

      const result = experiment.analyze(channelData, inputs);

      // Real timing statistics of what actually arrived (previously hard-coded placeholders).
      const times = primary.map((s) => s.t);
      const first = computeTimingStats(times);
      const timing = computeTimingStats(times, Math.max(3 * first.medianIntervalMs, 1));
      const stats: TraceStats = {
        rateHz: timing.meanHz,
        jitterPct: timing.jitterCv,
        dropouts: timing.dropouts,
        dropoutPct: timing.count > 1 ? (100 * timing.dropouts) / (timing.count - 1) : 0,
        durationS: times.length > 1 ? (times[times.length - 1]! - times[0]!) / 1000 : 0,
        calibrated: false,
        noiseFloor: 0,
      };

      if (!Number.isFinite(result.measured) || !Number.isFinite(result.uncertainty)) {
        throw new Error("The analysis could not produce a number from this recording. Check the setup steps and try again.");
      }
      // Shares are each term's fraction of the total variance (not fixed numbers).
      const terms = [
        { name: "measurement", value: result.measured, uncertainty: result.uncertainty, unit: result.unit },
        ...(result.reference !== null
          ? [{ name: "reference", value: result.reference, uncertainty: result.referenceUncertainty, unit: result.unit }]
          : []),
      ];
      const totalVar = terms.reduce((s, t) => s + t.uncertainty ** 2, 0);
      const pendUncBudget: BudgetTerm[] = terms.map((t) => ({
        ...t,
        share: totalVar > 0 ? t.uncertainty ** 2 / totalVar : 1 / terms.length,
      }));

      const v = judge(result, stats, [], pendUncBudget);
      setVerdict(v);
      setExpResult(result);
      setExpStats(stats);
      setBudget(pendUncBudget);
      setState("RESULT");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Analysis failed.");
      setState("ERROR");
    }
  }, [state, experiment, inputs]);

  const handleReset = useCallback(() => {
    setState("SETUP");
    setVerdict(null);
    setExpResult(null);
    setExpStats(null);
    setBudget([]);
    setChartData([]);
    setProgress(0);
    setErrorMsg("");
    setShowNotebook(false);
    setShowSpirit(false);
    setDiagnoses([]);
    replay?.onPlayStateChange("ready");
  }, [replay]);

  const channelList = [...channelsRef.current.values()].map((ch) => ({
    name: ch.name,
    unit: ch.unit,
    samples: ch.samples,
  }));

  return (
    <div style={{ maxWidth: 1080, margin: "0 auto", padding: "8px 0" }}>
      <h2 style={{ fontSize: 22, fontWeight: 300, marginBottom: 4 }}>{experiment.name}</h2>
      <p style={{ fontSize: 13, color: "#b4a9d6", marginBottom: 20 }}>{experiment.plain}</p>

      {experiment.safetyNote && state === "SETUP" && (
        <div style={{
          padding: "10px 14px", background: "rgba(200,160,50,0.08)",
          border: "1px solid rgba(200,160,50,0.2)", borderRadius: 6,
          fontSize: 13, color: "#ffe066", marginBottom: 16,
        }}>
          ⚠ {experiment.safetyNote}
        </div>
      )}

      {/* Responsive side-by-side layout: Animated Demo (left) + Live Controls / Results (right) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
          gap: 24,
          alignItems: "start",
          width: "100%",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <HowTo
            experimentId={experiment.id}
            compact={state !== "SETUP"}
            externalPlaying={replay ? replay.playState === "playing" : undefined}
            externalProgress={replay ? (replay.playState === "done" ? 1 : progress) : undefined}
            speed={replay?.speed}
          />
        </div>

        <div style={{ minWidth: 0 }}>

      {state === "SETUP" && replay && (
        <div className="sx-box" style={{ padding: 16, textAlign: "center", marginBottom: 16 }}>
          <p className="sx-muted" style={{ margin: 0 }}>
            Trace loaded. Press <strong>Play</strong> or <strong>Skip to Verdict</strong> above to analyse it.
          </p>
        </div>
      )}
      {state === "SETUP" && !replay && source === "camera" && (
        <div className="sx-box" style={{ padding: 16, marginBottom: 16 }}>
          <p style={{ marginBottom: 12 }}>This experiment uses the laptop camera, so it runs on the Apparition Gate page — not with the phone.</p>
          <Link to="/gate" className="sx-btn sx-btn--cyan sx-btn--small">Open the Apparition Gate &rarr;</Link>
        </div>
      )}
      {state === "SETUP" && !replay && source === "mic" && (
        <div className="sx-box" style={{ padding: 16, marginBottom: 16 }}>
          <p>Live microphone capture isn&apos;t connected to the Lab yet, so this experiment can&apos;t record right now.</p>
        </div>
      )}
      {state === "SETUP" && !replay && source === "phone" && (
        <InputsForm specs={experiment.inputs} onSubmit={handleInputsSubmit} />
      )}

      {state === "READY_CHECK" && (
        <div style={{ textAlign: "center" }}>
          <p style={{ fontSize: 16, marginBottom: 16 }}>Ready to record?</p>
          <p style={{ fontSize: 13, color: "#b4a9d6", marginBottom: 12 }}>
            Recording lasts {recordMs / 1000} seconds. Hold the phone steady or perform the experiment motion.
          </p>
          <p role="status" style={{ fontSize: 13, marginBottom: 20, color: liveStatus === "live" ? "#00ff99" : "#ffe066" }}>
            {liveStatus === "live" && "Phone connected — live data is streaming."}
            {liveStatus === "waiting-phone" && (
              <>
                No phone yet — <Link to="/session" style={{ color: "#00ffff" }}>scan the QR</Link> (room {room.code ?? "…"}), or{" "}
                <Link to="/replay" style={{ color: "#00ffff" }}>use Replay</Link>.
              </>
            )}
            {liveStatus === "connecting" && "Connecting to the séance…"}
            {liveStatus === "error" && "Can't reach the séance server — retrying… (Replay works offline.)"}
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <button onClick={() => setState("SETUP")} style={{
              padding: "12px 20px", background: "#1a0a2e", border: "1px solid #3d2466",
              color: "#c9bfe6", borderRadius: 6, cursor: "pointer", fontSize: 14,
            }}>← Change inputs</button>
            <button onClick={handleStartRecording} disabled={liveStatus !== "live"} style={{
              padding: "12px 32px", background: "#2a0a4a", border: "1px solid #5a2d8c",
              color: "#e6e0ff", borderRadius: 6, cursor: liveStatus === "live" ? "pointer" : "not-allowed", fontSize: 16,
              opacity: liveStatus === "live" ? 1 : 0.5,
            }}>Begin Recording</button>
          </div>
        </div>
      )}

      {state === "RECORDING" && (
        <div style={{ textAlign: "center" }}>
          <p style={{ fontSize: 18, marginBottom: 12, color: "#00ffff" }}>Recording...</p>
          <div style={{ width: "100%", height: 6, background: "#1a0a2e", borderRadius: 3, marginBottom: 16 }}>
            <div style={{
              width: `${progress * 100}%`, height: "100%",
              background: "#ff00ff", borderRadius: 3, transition: "width 0.1s",
            }} />
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
              gap: 16,
              alignItems: "start",
              textAlign: "left",
            }}
          >
            <div style={{ minWidth: 0 }}>
              <LiveChart data={chartData} label="signal" unit="SI" />
            </div>
            <div style={{ minWidth: 0 }}>
              <MotionTwin
                experimentId={experiment.id}
                channels={Object.fromEntries(
                  [...channelsRef.current.entries()].map(([id, ch]) => [id, ch.samples]),
                )}
                inputs={inputs}
                playing={replay ? replay.playState === "playing" : true}
                progress={replay ? progress : undefined}
              />
            </div>
          </div>
        </div>
      )}

      {state === "ANALYZING" && (
        <div style={{ textAlign: "center" }}>
          <p style={{ fontSize: 18, color: "#b4a9d6" }}>The oracle deliberates...</p>
        </div>
      )}

      {showSpirit && (
        <AskTheSpiritModal diagnoses={diagnoses} onClose={() => setShowSpirit(false)} />
      )}

      {showNotebook && verdict && (
        <NotebookView
          experimentId={experiment.id}
          experimentName={experiment.name}
          spookyTitle={experiment.spooky}
          plainDescription={experiment.plain}
          safetyNote={experiment.safetyNote}
          inputs={inputs}
          inputSpecs={experiment.inputs}
          channels={channelList}
          verdict={verdict}
          budget={budget}
          onClose={() => setShowNotebook(false)}
        />
      )}

      {state === "RESULT" && verdict && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <OraclePanel verdict={verdict} result={expResult} />
          <MotionTwin
            experimentId={experiment.id}
            channels={Object.fromEntries(
              [...channelsRef.current.entries()].map(([id, ch]) => [id, ch.samples]),
            )}
            inputs={inputs}
            result={expResult}
          />
          {expResult && expStats && (
            <button onClick={() => {
              const facts = {
                experimentId: experiment.id,
                result: expResult,
                stats: expStats,
                verdict,
                budget,
                inputs,
              };
              setDiagnoses(diagnoseDiscrepancies(facts));
              setShowSpirit(true);
            }} style={{
              padding: "10px 24px", background: "#1f0a35", border: "1px solid #558",
              color: "#00ffff", borderRadius: 6, cursor: "pointer", fontSize: 14,
              alignSelf: "flex-start",
            }}>Ask the Spirit</button>
          )}
          <button onClick={() => setShowNotebook(true)} style={{
            padding: "10px 24px", background: "#1f0a35", border: "1px solid #5a2d8c",
            color: "#c9bfe6", borderRadius: 6, cursor: "pointer", fontSize: 14,
            alignSelf: "flex-start",
          }}>Write it up (Lab Report)</button>
          <UncertaintyBudget budget={budget} dominantName={verdict.dominantTerm.name} />
          <ExportMenu
            experimentId={experiment.id}
            channels={channelList}
            verdict={verdict}
            inputs={inputs}
          />
          <button onClick={handleReset} style={{
            padding: "10px 24px", background: "#1a0a2e", border: "1px solid #3d2466",
            color: "#c9bfe6", borderRadius: 6, cursor: "pointer", fontSize: 14,
          }}>Run Again</button>
        </div>
      )}

      {state === "ERROR" && (
        <div style={{ textAlign: "center" }}>
          <p style={{ fontSize: 16, color: "#f66", marginBottom: 12 }}>{errorMsg}</p>
          <button onClick={handleReset} style={{
            padding: "10px 24px", background: "#2d1b4e", border: "1px solid #5a2d8c",
            color: "#e6e0ff", borderRadius: 6, cursor: "pointer",
          }}>Try Again</button>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
