import { useState } from "react";
import type { EngineState, SessionEngine } from "../core/session";
import { formatClock, PrimaryButton, Ring, Screen, SecondaryButton, TextArea } from "./components";

export function Break({ engine, state }: { engine: SessionEngine; state: EngineState }) {
  const [note, setNote] = useState("");
  const goal = state.session?.goal ?? "";
  const reminder = state.isBreakOver ? "Break's over. Ready when you are, no rush." : state.currentReminder;
  const ringColor = state.isBreakOver ? "var(--muted)" : "var(--break)";

  return (
    <Screen>
      <div className="text-center">
        <h2 className="font-display text-2xl">That's block {state.blocks} done.</h2>
        {goal && (
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            Nice work on: {goal}
          </p>
        )}
      </div>

      <div className="flex justify-center">
        <Ring progress={state.breakProgress} size={180} color={ringColor}>
          <span className="tabular text-3xl font-thin">{formatClock(state.breakRemaining)}</span>
          <span className="text-[10px] uppercase tracking-widest" style={{ color: "var(--muted)" }}>
            break
          </span>
        </Ring>
      </div>

      <p className="text-center text-sm" style={{ color: "var(--muted)" }}>
        {reminder}
      </p>

      <section>
        <p className="mb-2 text-sm font-semibold">So, how's it going so far? (optional)</p>
        <TextArea rows={2} value={note} placeholder="Jot a line, or leave it blank" onChange={(e) => setNote(e.target.value)} />
      </section>

      <div className="mt-auto flex justify-center gap-3 pt-2">
        <SecondaryButton onClick={() => engine.finishToWrapUp(note)}>Wrap it up</SecondaryButton>
        <PrimaryButton onClick={() => engine.startAnotherBlock(note)}>One more block</PrimaryButton>
      </div>
    </Screen>
  );
}
