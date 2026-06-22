import { describe, it, expect } from "vitest";
import { SessionEngine } from "./session";
import type { ChimeKind } from "./types";

/// Build an engine with a manually-advanced clock and a cue log.
function makeHarness() {
  let clock = 1_000_000; // arbitrary epoch ms
  const cues: ChimeKind[] = [];
  const engine = new SessionEngine({
    now: () => clock,
    onCue: (k) => cues.push(k),
  });
  return {
    engine,
    cues,
    advance(seconds: number) {
      clock += seconds * 1000;
    },
  };
}

describe("SessionEngine countdown loop", () => {
  it("starts a focus block with the full duration", () => {
    const { engine } = makeHarness();
    engine.startSession({ tasks: ["write tests"], durationMin: 25, deliverable: "", energy: "medium" });
    const s = engine.getSnapshot();
    expect(s.phase.kind).toBe("running");
    expect(s.remaining).toBe(25 * 60);
    expect(s.blocks).toBe(1);
    expect(s.isStopwatch).toBe(false);
  });

  it("fires the halfway cue once at the midpoint", () => {
    const h = makeHarness();
    h.engine.startSession({ tasks: ["x"], durationMin: 10, deliverable: "", energy: "high" });
    h.advance(5 * 60); // exactly halfway
    h.engine.tick();
    h.advance(10);
    h.engine.tick(); // should not re-fire
    expect(h.cues.filter((c) => c === "halfway").length).toBe(1);
  });

  it("fires the last-minute cue under 60s", () => {
    const h = makeHarness();
    h.engine.startSession({ tasks: ["x"], durationMin: 10, deliverable: "", energy: "low" });
    h.advance(9 * 60 + 5); // 55s remaining
    h.engine.tick();
    expect(h.cues).toContain("lastMinute");
    expect(h.engine.getSnapshot().isWarn).toBe(true);
  });

  it("completes the block and starts a 5-minute break for a <=25min block", () => {
    const h = makeHarness();
    h.engine.startSession({ tasks: ["x"], durationMin: 25, deliverable: "", energy: "medium" });
    h.advance(25 * 60);
    h.engine.tick();
    const s = h.engine.getSnapshot();
    expect(h.cues).toContain("complete");
    expect(s.phase.kind).toBe("breakTime");
    expect(s.breakRemaining).toBe(5 * 60);
  });

  it("gives a 10-minute break after a long (>25min) block", () => {
    const h = makeHarness();
    h.engine.startSession({ tasks: ["x"], durationMin: 50, deliverable: "", energy: "medium" });
    h.advance(50 * 60);
    h.engine.tick();
    expect(h.engine.getSnapshot().breakRemaining).toBe(10 * 60);
  });

  it("pausing freezes the countdown", () => {
    const h = makeHarness();
    h.engine.startSession({ tasks: ["x"], durationMin: 25, deliverable: "", energy: "medium" });
    h.advance(60);
    h.engine.tick();
    const before = h.engine.getSnapshot().remaining;
    h.engine.togglePause();
    h.advance(120); // time passes while paused
    h.engine.tick();
    expect(h.engine.getSnapshot().remaining).toBeCloseTo(before, 1);
  });
});

describe("SessionEngine stopwatch", () => {
  it("counts up and rounds elapsed minutes on finish", () => {
    const h = makeHarness();
    h.engine.startSession({ tasks: ["x"], durationMin: 0, deliverable: "", energy: "medium", isStopwatch: true });
    h.advance(90); // 1.5 min
    h.engine.tick();
    expect(h.engine.getSnapshot().elapsed).toBeCloseTo(90, 0);
    h.advance(40); // total 130s -> rounds to 2 min
    h.engine.tick();
    h.engine.finishBlock();
    expect(h.engine.getSnapshot().session?.durationMin).toBe(2);
    expect(h.cues).toContain("complete");
  });
});

describe("SessionEngine wrap-up", () => {
  it("builds the finished session and marks done", () => {
    const h = makeHarness();
    h.engine.startSession({ tasks: ["task A", "task B"], durationMin: 25, deliverable: "", energy: "medium" });
    h.advance(25 * 60);
    h.engine.tick(); // -> break
    h.engine.finishToWrapUp("felt good");
    const finished = h.engine.completeWrapUp({
      completedTasks: ["task A"],
      otherDelivered: "tidied notes",
      nextStep: "ship it",
      energyEnd: "high",
      reflection: "",
    });
    expect(finished?.delivered).toBe("task A; tidied notes");
    expect(finished?.notes).toBe("felt good");
    h.engine.markDone("/tmp/log.md");
    const phase = h.engine.getSnapshot().phase;
    expect(phase.kind).toBe("done");
    if (phase.kind === "done") expect(phase.logPath).toBe("/tmp/log.md");
  });
});
