import { describe, it, expect } from "vitest";
import { createBarClock } from "../src/looper/clock.js";
import { createMotionRecorder } from "../src/looper/recorder.js";
import { createLoopScheduler } from "../src/looper/scheduler.js";
import { reharmonise } from "../src/looper/reharmonise.js";
import { SCALES } from "../src/audio/scales.js";

describe("BarClock", () => {
  it("computes bar length from BPM", () => {
    const clock = createBarClock(120, 0);
    expect(clock.barLengthS).toBeCloseTo(2.0, 6);
  });

  it("currentBeat cycles through 0-3 in 4/4", () => {
    const clock = createBarClock(120, 0);
    const beatDur = 0.5;
    expect(clock.currentBeat(0)).toBe(0);
    expect(clock.currentBeat(beatDur * 1)).toBe(1);
    expect(clock.currentBeat(beatDur * 2)).toBe(2);
    expect(clock.currentBeat(beatDur * 3)).toBe(3);
    expect(clock.currentBeat(beatDur * 4)).toBe(0);
  });

  it("nextBarStart returns correct boundary", () => {
    const clock = createBarClock(120, 0);
    expect(clock.nextBarStart(0.5)).toBeCloseTo(2.0, 6);
    expect(clock.nextBarStart(2.5)).toBeCloseTo(4.0, 6);
  });

  it("clamps BPM to 60-160 range", () => {
    const clock = createBarClock(30, 0);
    expect(clock.bpm).toBe(60);
    clock.setBpm(200);
    expect(clock.bpm).toBe(160);
  });
});

describe("MotionRecorder", () => {
  it("transitions idle -> armed -> recording -> done", () => {
    const clock = createBarClock(120, 0);
    const recorder = createMotionRecorder(clock);

    expect(recorder.state).toBe("idle");

    recorder.arm(1);
    expect(recorder.state).toBe("armed");

    // Simulate ticking just before bar boundary
    recorder.tick(1.995);
    expect(recorder.state).toBe("recording");

    recorder.record({ t: 2.0, pitch: 0.5, cutoff: 1000, gate: true });
    recorder.record({ t: 2.5, pitch: 0.6, cutoff: 1200, gate: true });

    // Tick past the 1-bar duration (2s at 120bpm)
    recorder.tick(4.1);
    expect(recorder.state).toBe("done");
    expect(recorder.loop).not.toBeNull();
    expect(recorder.loop!.frames.length).toBe(2);
    expect(recorder.loop!.bars).toBe(1);
  });

  it("starts on the bar line even when a 25 ms timer steps over the 10 ms window", () => {
    const clock = createBarClock(120, 0); // 2 s bars
    const recorder = createMotionRecorder(clock);
    recorder.arm(1);
    // ticks at 0.5, 0.525, ... never land in [1.99, 2.0); one lands just after the bar line
    let t = 0.5;
    while (recorder.state === "armed" && t < 3) {
      recorder.tick(t);
      t += 0.025 + 0.0001;
    }
    expect(recorder.state).toBe("recording");
    expect(t).toBeLessThan(2.1);
    recorder.record({ t: 2.05, pitch: 440, cutoff: 1000, gate: true });
    recorder.tick(4.05);
    expect(recorder.state).toBe("done");
    expect(recorder.loop!.startTime).toBe(2);
    expect(recorder.loop!.durationS).toBe(2);
  });

  it("stays on the bar grid: every one of 8 iterations restarts within 5 ms of a bar line", () => {
    const clock = createBarClock(90, 0); // 2.6667 s bars
    const recorder = createMotionRecorder(clock);
    recorder.arm(2);
    let t = 0.3;
    while (recorder.state !== "done" && t < 20) {
      recorder.tick(t);
      if (recorder.state === "recording") recorder.record({ t, pitch: 220 + Math.round(t * 10), cutoff: 1500, gate: true });
      t += 0.025;
    }
    const loop = recorder.loop!;
    // the loop starts exactly on a bar line
    const barsIn = loop.startTime / clock.barLengthS;
    expect(Math.abs(barsIn - Math.round(barsIn)) * clock.barLengthS).toBeLessThan(0.005);

    const scheduler = createLoopScheduler(clock);
    const id = scheduler.addLoop(loop);
    for (let k = 1; k <= 8; k++) {
      const iterationStart = loop.startTime + k * loop.durationS;
      const p = scheduler.progress(id, iterationStart);
      const errS = Math.min(p, 1 - p) * loop.durationS;
      expect(errS).toBeLessThan(0.005);
      expect(clock.nextBarStart(iterationStart - 1e-6)).toBeCloseTo(iterationStart, 6);
    }
  });

  it("does not record frames when idle", () => {
    const clock = createBarClock(120, 0);
    const recorder = createMotionRecorder(clock);
    recorder.record({ t: 0, pitch: 0, cutoff: 0, gate: false });
    expect(recorder.loop).toBeNull();
  });
});

describe("LoopScheduler", () => {
  it("adds and retrieves loops", () => {
    const clock = createBarClock(120, 0);
    const scheduler = createLoopScheduler(clock);

    const loop = {
      startTime: 0,
      durationS: 2,
      bars: 1,
      frames: [
        { t: 0, pitch: 0.3, cutoff: 800, gate: true },
        { t: 1, pitch: 0.7, cutoff: 1200, gate: true },
      ],
    };

    const id = scheduler.addLoop(loop);
    expect(scheduler.channels.length).toBe(1);

    const frame = scheduler.getFrame(id, 0.2);
    expect(frame).not.toBeNull();
    expect(frame!.pitch).toBe(0.3);
  });

  it("caps at 4 concurrent loops", () => {
    const clock = createBarClock(120, 0);
    const scheduler = createLoopScheduler(clock);
    const loop = { startTime: 0, durationS: 2, bars: 1, frames: [{ t: 0, pitch: 0, cutoff: 0, gate: false }] };

    for (let i = 0; i < 5; i++) {
      scheduler.addLoop(loop);
    }
    expect(scheduler.channels.length).toBe(4);
  });

  it("progress returns 0-1 normalized position", () => {
    const clock = createBarClock(120, 0);
    const scheduler = createLoopScheduler(clock);
    const loop = { startTime: 0, durationS: 2, bars: 1, frames: [{ t: 0, pitch: 0, cutoff: 0, gate: false }] };
    const id = scheduler.addLoop(loop);

    const p = scheduler.progress(id, 1.0);
    expect(p).toBeCloseTo(0.5, 6);
  });

  it("muted loop returns null frame", () => {
    const clock = createBarClock(120, 0);
    const scheduler = createLoopScheduler(clock);
    const loop = { startTime: 0, durationS: 2, bars: 1, frames: [{ t: 0, pitch: 0.5, cutoff: 500, gate: true }] };
    const id = scheduler.addLoop(loop);

    scheduler.muteLoop(id, true);
    expect(scheduler.getFrame(id, 0.5)).toBeNull();
  });
});

describe("reharmonise", () => {
  it("keeps the scale step when the scale changes, and leaves the pitch alone in the same scale", () => {
    for (let i = 0; i < SCALES.graveyard.length; i++) {
      const hz = SCALES.graveyard[i]!;
      expect(reharmonise(hz, "graveyard", "graveyard")).toBe(hz);
      expect(reharmonise(hz, "graveyard", "crypt")).toBe(SCALES.crypt[i]!);
    }
    expect(reharmonise(0, "graveyard", "fog")).toBe(0);
  });
});
