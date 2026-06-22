// Pure domain types, ported from the Swift app (Models/Session.swift,
// State/SessionController.swift). No platform imports live in core/.

/// Energy level, matching the skill's low/medium/high scale (Energy in Session.swift).
export type Energy = "low" | "medium" | "high";

export const ENERGY_LEVELS: Energy[] = ["low", "medium", "high"];

export function energyLabel(e: Energy): string {
  return e.charAt(0).toUpperCase() + e.slice(1);
}

/// The three audio cues, matching the note sequences from Chimer.swift.
export type ChimeKind = "halfway" | "lastMinute" | "complete";

/// The phases of the app's loop (AppPhase in SessionController.swift).
export type Phase =
  | { kind: "intake" }
  | { kind: "running" }
  | { kind: "breakTime" }
  | { kind: "wrapUp" }
  | { kind: "done"; logPath: string };

/// One focus session (Session in Session.swift). Times are epoch ms so the
/// log formatter and tests stay deterministic and platform-free.
export interface Session {
  startedAt: number;
  endedAt: number | null;
  durationMin: number;
  blocks: number;
  isStopwatch: boolean;

  /// Intake plan as one line (tasks joined with "; ").
  goal: string;
  tasks: string[];
  deliverable: string;

  /// Wrap-up summary line (checked tasks + any "Other"), joined with "; ".
  delivered: string;
  completedTasks: string[];
  otherDelivered: string;

  energyStart: Energy;
  energyEnd: Energy | null;

  nextStep: string;
  notes: string;
  reflection: string;
}

export function makeSession(args: {
  startedAt: number;
  durationMin: number;
  tasks: string[];
  deliverable: string;
  energyStart: Energy;
  isStopwatch?: boolean;
}): Session {
  const isStopwatch = args.isStopwatch ?? false;
  return {
    startedAt: args.startedAt,
    endedAt: null,
    durationMin: isStopwatch ? 0 : args.durationMin,
    blocks: 0,
    isStopwatch,
    goal: args.tasks.join("; "),
    tasks: args.tasks,
    deliverable: args.deliverable,
    delivered: "",
    completedTasks: [],
    otherDelivered: "",
    energyStart: args.energyStart,
    energyEnd: null,
    nextStep: "",
    notes: "",
    reflection: "",
  };
}
