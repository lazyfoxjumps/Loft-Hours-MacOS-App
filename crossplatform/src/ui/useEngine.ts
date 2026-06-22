import { useEffect, useRef, useSyncExternalStore } from "react";
import { SessionEngine } from "../core/session";
import { playChime } from "../platform/audio";
import { notify } from "../platform/notify";

/// Creates the single SessionEngine, wires audio + notification cues to it, and
/// drives the ~5Hz ticker (mirroring the macOS 0.2s RunLoop timer). Returns the
/// live snapshot plus the engine for issuing commands.
export function useEngine() {
  const ref = useRef<SessionEngine | null>(null);
  if (ref.current === null) {
    ref.current = new SessionEngine({ onCue: playChime, onNotify: notify });
  }
  const engine = ref.current;

  const state = useSyncExternalStore(engine.subscribe, engine.getSnapshot);

  useEffect(() => {
    const id = setInterval(() => {
      const kind = engine.getSnapshot().phase.kind;
      if (kind === "running") engine.tick();
      else if (kind === "breakTime") engine.breakTick();
    }, 200);
    return () => clearInterval(id);
  }, [engine]);

  return { engine, state };
}
