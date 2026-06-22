import { describe, it, expect } from "vitest";
import { buildMarkdown, logRelativePath } from "./logFormat";
import { makeSession } from "./types";

function finishedSession() {
  // 2026-06-22 09:05 local
  const start = new Date(2026, 5, 22, 9, 5, 0).getTime();
  const end = new Date(2026, 5, 22, 9, 30, 0).getTime();
  const s = makeSession({ startedAt: start, durationMin: 25, tasks: ["write tests", "fix bug"], deliverable: "", energyStart: "medium" });
  s.endedAt = end;
  s.blocks = 1;
  s.completedTasks = ["write tests"];
  s.otherDelivered = "answered email";
  s.delivered = "write tests; answered email";
  s.energyEnd = "high";
  s.nextStep = "ship it";
  s.notes = "felt focused";
  s.reflection = "good session";
  return s;
}

describe("logFormat", () => {
  it("builds the YYYY/MM/YYYY-MM-DD-HHMM.md path", () => {
    expect(logRelativePath(finishedSession())).toBe("2026/06/2026-06-22-0905.md");
  });

  it("writes frontmatter matching the macOS app schema", () => {
    const md = buildMarkdown(finishedSession());
    expect(md).toContain("date: 2026-06-22");
    expect(md).toContain("start: 09:05");
    expect(md).toContain("end: 09:30");
    expect(md).toContain("duration_min: 25");
    expect(md).toContain("blocks: 1");
    expect(md).toContain("goal: write tests; fix bug");
    expect(md).toContain("delivered: write tests; answered email");
    expect(md).toContain("energy_start: medium");
    expect(md).toContain("energy_end: high");
    expect(md).toContain("next_step: ship it");
  });

  it("renders the done-checklist with checked/unchecked marks and other", () => {
    const md = buildMarkdown(finishedSession());
    expect(md).toContain("- [x] write tests");
    expect(md).toContain("- [ ] fix bug");
    expect(md).toContain("- [x] (other) answered email");
    expect(md).toContain("## Reflection");
    expect(md).toContain("good session");
  });
});
