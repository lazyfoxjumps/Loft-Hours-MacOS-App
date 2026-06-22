// The full focus loop: intake -> focus -> break -> (focus -> break)* -> wrap-up
// -> log. Ported from State/SessionController.swift, MVP slice (no Google
// Calendar, no environment setup/teardown, no analytics).
//
// Pure and platform-free: audio + notification cues are injected as callbacks,
// and `now()` is injectable so the tick logic is deterministic under tests.
// The engine never writes files; completeWrapUp() returns the finished Session
// and the caller persists it, then calls markDone(path).

import type { ChimeKind, Energy, Phase, Session } from "./types";
import { makeSession } from "./types";
import { blockComplete, breakOver, breakReminderFor, halfway, lastMinute, pick } from "./messages";

export interface EngineOptions {
  onCue?: (kind: ChimeKind) => void;
  onNotify?: (body: string) => void;
  now?: () => number; // epoch ms; defaults to Date.now
}

/// The immutable snapshot the UI renders (includes derived values).
export interface EngineState {
  phase: Phase;
  session: Session | null;
  remaining: number; // seconds
  isPaused: boolean;
  elapsed: number; // seconds (stopwatch)
  breakRemaining: number; // seconds
  isBreakOver: boolean;
  blocks: number;
  progress: number; // 0..1
  breakProgress: number; // 0..1
  isWarn: boolean;
  isStopwatch: boolean;
  currentReminder: string;
}

const REWIND_SECONDS = 60;

export class SessionEngine {
  private now: () => number;
  private onCue: (kind: ChimeKind) => void;
  private onNotify: (body: string) => void;

  private phase: Phase = { kind: "intake" };
  private session: Session | null = null;
  private remaining = 0;
  private isPaused = false;
  private elapsed = 0;
  private breakRemaining = 0;
  private isBreakOver = false;
  private blocks = 0;

  // Focus-block bookkeeping
  private endDate: number | null = null;
  private effectiveTotal = 0;
  private blockTotal = 0;
  private lastBlockMinutes = 25;
  private plannedFocusMinutes = 0;

  // Stopwatch bookkeeping
  private stopwatchStartRef: number | null = null;

  // Break bookkeeping
  private breakEndDate: number | null = null;
  private breakTotal = 0;

  // Per-block cue flags
  private halfwayFired = false;
  private lastMinuteFired = false;

  private checkInNotes: string[] = [];

  private listeners = new Set<() => void>();
  private snapshot: EngineState;

  constructor(opts: EngineOptions = {}) {
    this.now = opts.now ?? Date.now;
    this.onCue = opts.onCue ?? (() => {});
    this.onNotify = opts.onNotify ?? (() => {});
    this.snapshot = this.build();
  }

  // MARK: - Subscription (useSyncExternalStore-friendly)

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): EngineState => this.snapshot;

  private get isStopwatch(): boolean {
    return this.session?.isStopwatch === true;
  }

  private progress(): number {
    if (this.effectiveTotal <= 0) return 0;
    return Math.max(0, Math.min(1, 1 - this.remaining / this.effectiveTotal));
  }

  private breakProgress(): number {
    if (this.breakTotal <= 0) return 0;
    return Math.max(0, Math.min(1, 1 - this.breakRemaining / this.breakTotal));
  }

  private build(): EngineState {
    return {
      phase: this.phase,
      session: this.session,
      remaining: this.remaining,
      isPaused: this.isPaused,
      elapsed: this.elapsed,
      breakRemaining: this.breakRemaining,
      isBreakOver: this.isBreakOver,
      blocks: this.blocks,
      progress: this.progress(),
      breakProgress: this.breakProgress(),
      isWarn: this.phase.kind === "running" && this.remaining > 0 && this.remaining <= 60,
      isStopwatch: this.isStopwatch,
      currentReminder: breakReminderFor(this.blocks),
    };
  }

  private commit(): void {
    this.snapshot = this.build();
    for (const l of this.listeners) l();
  }

  // MARK: - Intake -> focus

  startSession(args: {
    tasks: string[];
    durationMin: number;
    deliverable: string;
    energy: Energy;
    isStopwatch?: boolean;
  }): void {
    const isStopwatch = args.isStopwatch ?? false;
    this.session = makeSession({
      startedAt: this.now(),
      durationMin: isStopwatch ? 0 : args.durationMin,
      tasks: args.tasks,
      deliverable: args.deliverable,
      energyStart: args.energy,
      isStopwatch,
    });
    this.blocks = 0;
    this.plannedFocusMinutes = 0;
    this.checkInNotes = [];
    this.startFocusBlock(args.durationMin);
  }

  private startFocusBlock(minutes: number): void {
    if (this.isStopwatch) {
      this.startStopwatchBlock();
      return;
    }
    this.lastBlockMinutes = minutes;
    this.blocks += 1;
    this.plannedFocusMinutes += minutes;
    if (this.session) {
      this.session.blocks = this.blocks;
      this.session.durationMin = this.plannedFocusMinutes;
    }
    this.blockTotal = minutes * 60;
    this.remaining = this.blockTotal;
    this.effectiveTotal = this.blockTotal;
    this.halfwayFired = false;
    this.lastMinuteFired = false;
    this.isPaused = false;
    this.endDate = this.now() + this.remaining * 1000;
    this.phase = { kind: "running" };
    this.commit();
  }

  private startStopwatchBlock(): void {
    this.blocks += 1;
    if (this.session) this.session.blocks = this.blocks;
    this.elapsed = 0;
    this.stopwatchStartRef = this.now();
    this.endDate = null;
    this.remaining = 0;
    this.blockTotal = 0;
    this.effectiveTotal = 0;
    this.halfwayFired = false;
    this.lastMinuteFired = false;
    this.isPaused = false;
    this.phase = { kind: "running" };
    this.commit();
  }

  // MARK: - Focus controls

  togglePause(): void {
    if (this.phase.kind !== "running") return;
    if (this.isPaused) {
      if (this.isStopwatch) {
        this.stopwatchStartRef = this.now() - this.elapsed * 1000;
      } else {
        this.endDate = this.now() + this.remaining * 1000;
      }
      this.isPaused = false;
    } else {
      this.isPaused = true;
    }
    this.commit();
  }

  rewind(): void {
    if (this.phase.kind !== "running" || this.isStopwatch) return;
    this.remaining = Math.min(this.remaining + REWIND_SECONDS, this.blockTotal);
    if (!this.isPaused) this.endDate = this.now() + this.remaining * 1000;
    this.commit();
  }

  /// End the focus block (natural completion, Skip, or stopwatch Stop) and
  /// start the break.
  finishBlock(): void {
    if (this.phase.kind !== "running") return;
    if (this.isStopwatch) {
      const minutes = Math.max(1, Math.round(this.elapsed / 60));
      this.lastBlockMinutes = minutes;
      this.plannedFocusMinutes += minutes;
      if (this.session) this.session.durationMin = this.plannedFocusMinutes;
    }
    this.remaining = 0;
    this.onCue("complete");
    this.onNotify(pick(blockComplete));
    this.startBreak();
  }

  // MARK: - Break

  private startBreak(): void {
    this.breakTotal = this.isStopwatch || this.lastBlockMinutes <= 25 ? 5 * 60 : 10 * 60;
    this.breakRemaining = this.breakTotal;
    this.isBreakOver = false;
    this.breakEndDate = this.now() + this.breakRemaining * 1000;
    this.phase = { kind: "breakTime" };
    this.commit();
  }

  recordCheckIn(note: string): void {
    const trimmed = note.trim();
    if (trimmed.length > 0) this.checkInNotes.push(trimmed);
  }

  startAnotherBlock(checkIn: string): void {
    this.recordCheckIn(checkIn);
    this.startFocusBlock(this.lastBlockMinutes);
  }

  finishToWrapUp(checkIn: string): void {
    this.recordCheckIn(checkIn);
    if (this.session) this.session.endedAt = this.now();
    this.phase = { kind: "wrapUp" };
    this.commit();
  }

  // MARK: - Wrap-up -> log

  /// Apply wrap-up fields and return the finished Session for the caller to
  /// persist. The caller then calls markDone(path) (or markDone with an error
  /// string) to advance to the done screen.
  completeWrapUp(args: {
    completedTasks: string[];
    otherDelivered: string;
    nextStep: string;
    energyEnd: Energy;
    reflection: string;
  }): Session | null {
    if (!this.session) return null;
    const s = this.session;
    s.completedTasks = args.completedTasks;
    s.otherDelivered = args.otherDelivered;
    const parts = [...args.completedTasks, ...(args.otherDelivered ? [args.otherDelivered] : [])];
    s.delivered = parts.join("; ");
    s.nextStep = args.nextStep;
    s.energyEnd = args.energyEnd;
    s.reflection = args.reflection;
    s.notes = this.checkInNotes.join("\n");
    if (s.endedAt === null) s.endedAt = this.now();
    return s;
  }

  markDone(logPath: string): void {
    this.phase = { kind: "done", logPath };
    this.commit();
  }

  reset(): void {
    this.clear();
    this.commit();
  }

  /// Abandon the session without logging and return to intake.
  discardAndRestart(): void {
    this.clear();
    this.commit();
  }

  private clear(): void {
    this.session = null;
    this.remaining = 0;
    this.breakRemaining = 0;
    this.effectiveTotal = 0;
    this.blockTotal = 0;
    this.blocks = 0;
    this.plannedFocusMinutes = 0;
    this.checkInNotes = [];
    this.isPaused = false;
    this.isBreakOver = false;
    this.endDate = null;
    this.breakEndDate = null;
    this.elapsed = 0;
    this.stopwatchStartRef = null;
    this.phase = { kind: "intake" };
  }

  // MARK: - Tickers (driven externally at ~5Hz, mirroring the 0.2s Swift timer)

  tick(): void {
    if (this.isStopwatch) {
      if (this.stopwatchStartRef === null || this.isPaused) return;
      this.elapsed = Math.max(0, (this.now() - this.stopwatchStartRef) / 1000);
      this.commit();
      return;
    }
    if (this.endDate === null || this.isPaused) return;
    this.remaining = Math.max(0, (this.endDate - this.now()) / 1000);

    if (!this.halfwayFired && this.blockTotal > 0 && this.remaining > 0 && this.remaining <= this.blockTotal / 2) {
      this.halfwayFired = true;
      this.onCue("halfway");
      this.onNotify(pick(halfway));
    }
    if (!this.lastMinuteFired && this.remaining > 0 && this.remaining <= 60) {
      this.lastMinuteFired = true;
      this.onCue("lastMinute");
      this.onNotify(pick(lastMinute));
    }
    if (this.remaining <= 0) {
      this.finishBlock();
      return;
    }
    this.commit();
  }

  breakTick(): void {
    if (this.breakEndDate === null) return;
    this.breakRemaining = Math.max(0, (this.breakEndDate - this.now()) / 1000);
    if (this.breakRemaining <= 0 && !this.isBreakOver) {
      this.isBreakOver = true;
      this.onCue("halfway");
      this.onNotify(pick(breakOver));
    }
    this.commit();
  }
}
