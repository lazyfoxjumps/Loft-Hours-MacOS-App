// The Markdown session-log format + path scheme, ported from
// Services/SessionStore.swift. Pure string building; the actual file write
// lives in platform/fs.ts. The frontmatter mirrors what the macOS app and the
// study-with-me skill produce, so logs stay interchangeable in ~/Documents/study-log.

import type { Session } from "./types";

function pad(n: number, width = 2): string {
  return String(n).padStart(width, "0");
}

interface Parts {
  year: string;
  month: string;
  day: string; // yyyy-MM-dd
  stamp: string; // yyyy-MM-dd-HHmm
}

function parts(epochMs: number): Parts {
  const d = new Date(epochMs);
  const y = d.getFullYear();
  const mo = d.getMonth() + 1;
  const da = d.getDate();
  const hh = d.getHours();
  const mm = d.getMinutes();
  return {
    year: String(y),
    month: pad(mo),
    day: `${y}-${pad(mo)}-${pad(da)}`,
    stamp: `${y}-${pad(mo)}-${pad(da)}-${pad(hh)}${pad(mm)}`,
  };
}

function hhmm(epochMs: number): string {
  const d = new Date(epochMs);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/// Relative path under the log directory: YYYY/MM/YYYY-MM-DD-HHMM.md
export function logRelativePath(session: Session): string {
  const p = parts(session.startedAt);
  return `${p.year}/${p.month}/${p.stamp}.md`;
}

/// The full Markdown body for a finished session (SessionStore.write).
export function buildMarkdown(session: Session): string {
  const end = session.endedAt ?? Date.now();
  const lines: string[] = [];

  lines.push("---");
  lines.push(`date: ${parts(session.startedAt).day}`);
  lines.push(`start: ${hhmm(session.startedAt)}`);
  lines.push(`end: ${hhmm(end)}`);
  lines.push(`duration_min: ${session.durationMin}`);
  lines.push(`blocks: ${session.blocks}`);
  lines.push(`goal: ${session.goal}`);
  lines.push(`delivered: ${session.delivered}`);
  lines.push(`energy_start: ${session.energyStart}`);
  lines.push(`energy_end: ${session.energyEnd ?? session.energyStart}`);
  lines.push(`next_step: ${session.nextStep}`);
  lines.push("---");

  const other = session.otherDelivered.trim();
  if (session.tasks.length > 0 || other.length > 0) {
    lines.push("");
    lines.push("## Done");
    for (const task of session.tasks) {
      const mark = session.completedTasks.includes(task) ? "x" : " ";
      lines.push(`- [${mark}] ${task}`);
    }
    if (other.length > 0) {
      lines.push(`- [x] (other) ${other}`);
    }
  }

  lines.push("");
  lines.push("## Notes");
  lines.push(session.notes.length === 0 ? "" : session.notes);

  const reflection = session.reflection.trim();
  if (reflection.length > 0) {
    lines.push("");
    lines.push("## Reflection");
    lines.push(reflection);
  }
  lines.push("");

  return lines.join("\n");
}
