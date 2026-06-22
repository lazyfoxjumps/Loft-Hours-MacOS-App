import type { SessionEngine } from "../core/session";
import type { EngineState } from "../core/session";
import { formatClock, IconButton, Ring, Screen } from "./components";

export function Timer({ engine, state }: { engine: SessionEngine; state: EngineState }) {
  const warn = state.isWarn;
  const color = warn ? "var(--warn)" : "var(--accent)";
  const time = state.isStopwatch ? state.elapsed : state.remaining;
  const progress = state.isStopwatch ? 1 : state.progress;
  const goal = state.session?.goal ?? "";

  return (
    <Screen>
      <div className="flex flex-1 flex-col items-center justify-center gap-8">
        {goal && (
          <p className="max-w-xs text-center text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--muted)" }}>
            {goal}
          </p>
        )}

        <Ring progress={progress} size={264} color={color}>
          <span className="tabular text-6xl font-thin" style={{ color }}>
            {formatClock(time)}
          </span>
          {state.isPaused && (
            <span className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
              Paused
            </span>
          )}
        </Ring>

        <div className="flex items-center gap-5">
          {!state.isStopwatch && (
            <IconButton label="Rewind a minute" onClick={() => engine.rewind()}>
              <span className="text-lg">⏪</span>
            </IconButton>
          )}
          <IconButton label={state.isPaused ? "Resume" : "Pause"} primary size={56} onClick={() => engine.togglePause()}>
            <span className="text-xl">{state.isPaused ? "▶" : "❚❚"}</span>
          </IconButton>
          <IconButton label={state.isStopwatch ? "Stop" : "Skip to break"} onClick={() => engine.finishBlock()}>
            <span className="text-lg">{state.isStopwatch ? "⏹" : "⏭"}</span>
          </IconButton>
        </div>
      </div>
    </Screen>
  );
}
