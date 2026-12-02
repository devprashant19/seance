import { describe, expect, it } from "vitest";
import { decodeTrace } from "seance-core";
import { appendSamples, buildRecordedTrace, type RecordedChannel } from "../src/tools/record-trace.js";

const meta = { id: "trace-test", label: "test", experiment: "free-fall", spiritId: "p1", createdAt: "2026-12-02T00:00:00Z" };

describe("record_trace: what gets saved", () => {
  it("keeps accelG (with gravity) and accel (without) as separate channels under their real ids", () => {
    const store = new Map<string, RecordedChannel>();
    // a phone at rest: accelG reads ~9.81 on z, accel (gravity removed) reads ~0
    appendSamples(store, "accelG", [0, 16], [[0, 0], [0, 0], [9.81, 9.8]]);
    appendSamples(store, "accel", [0, 16], [[0, 0], [0, 0], [0.01, -0.02]]);
    const trace = buildRecordedTrace(store, meta);
    const ids = (trace.channels as readonly { id: string }[]).map((c) => c.id);
    expect(ids).toEqual(["accelG", "accel"]);
    const accelG = decodeTrace(trace).channels.find((c) => c.id === "accelG")!;
    expect(accelG.data[2]).toEqual([9.81, 9.8]);
  });

  it("stores samples axis-major ([axis][sample]) so decodeTrace reads them correctly", () => {
    const store = new Map<string, RecordedChannel>();
    appendSamples(store, "gyro", [0, 10, 20], [[1, 2, 3], [4, 5, 6], [7, 8, 9]]);
    appendSamples(store, "gyro", [30], [[10], [11], [12]]);
    const gyro = decodeTrace(buildRecordedTrace(store, meta)).channels.find((c) => c.id === "gyro")!;
    expect(gyro.data.length).toBe(3);
    expect(gyro.t).toEqual([0, 10, 20, 30]);
    expect(gyro.data[2]).toEqual([7, 8, 9, 12]);
  });
});
