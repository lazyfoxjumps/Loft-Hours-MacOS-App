import { useState } from "react";
import type { SessionEngine } from "../core/session";
import type { Energy } from "../core/types";
import { ENERGY_LEVELS, energyLabel } from "../core/types";
import { primeAudio } from "../platform/audio";
import { FieldLabel, PrimaryButton, Screen, Segmented, TextInput } from "./components";

type DurationChoice = "25" | "50" | "90" | "custom";

export function Intake({ engine, name, onOpenSettings }: { engine: SessionEngine; name: string; onOpenSettings: () => void }) {
  const [tasks, setTasks] = useState<string[]>([""]);
  const [choice, setChoice] = useState<DurationChoice>("25");
  const [custom, setCustom] = useState("");
  const [stopwatch, setStopwatch] = useState(false);
  const [deliverable, setDeliverable] = useState("");
  const [energy, setEnergy] = useState<Energy>("medium");

  const cleanTasks = tasks.map((t) => t.trim()).filter((t) => t.length > 0);
  const resolvedMinutes = choice === "custom" ? parseInt(custom, 10) : parseInt(choice, 10);
  const minutesOk = stopwatch || (Number.isFinite(resolvedMinutes) && resolvedMinutes > 0);
  const canStart = cleanTasks.length > 0 && minutesOk;

  function updateTask(i: number, v: string) {
    setTasks((prev) => prev.map((t, idx) => (idx === i ? v : t)));
  }
  function addTask() {
    setTasks((prev) => [...prev, ""]);
  }
  function removeTask(i: number) {
    setTasks((prev) => (prev.length === 1 ? prev : prev.filter((_, idx) => idx !== i)));
  }

  function start() {
    if (!canStart) return;
    primeAudio();
    engine.startSession({
      tasks: cleanTasks,
      durationMin: stopwatch ? 0 : resolvedMinutes,
      deliverable: deliverable.trim(),
      energy,
      isStopwatch: stopwatch,
    });
  }

  return (
    <Screen>
      <header className="flex items-start justify-between">
        <div>
          <img src="/wordmark.svg" alt="Loft Hours" className="h-9 w-auto" />
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {name ? `Good to see you, ${name}. Let's make today count.` : "Good to see you. Let's make today count."}
          </p>
        </div>
        <button onClick={onOpenSettings} aria-label="Settings" title="Settings" className="text-lg" style={{ color: "var(--muted)" }}>
          ⚙
        </button>
      </header>

      <section>
        <FieldLabel>Hey, what are you working on today?</FieldLabel>
        <div className="flex flex-col gap-2">
          {tasks.map((t, i) => (
            <div key={i} className="flex items-center gap-2">
              <TextInput
                value={t}
                placeholder={i === 0 ? "Today, I'm working on..." : "And also..."}
                onChange={(e) => updateTask(i, e.target.value)}
              />
              {tasks.length > 1 && (
                <button onClick={() => removeTask(i)} aria-label="Remove this task" title="Remove this task" style={{ color: "var(--muted)" }}>
                  −
                </button>
              )}
            </div>
          ))}
          <button onClick={addTask} className="self-start text-sm font-semibold" style={{ color: "var(--accent)" }} title="Add another task">
            + Add another task
          </button>
        </div>
      </section>

      <section>
        <FieldLabel>How long are we going for?</FieldLabel>
        <div className={stopwatch ? "pointer-events-none opacity-45" : ""}>
          <Segmented<DurationChoice>
            options={[
              { label: "25 min", value: "25" },
              { label: "50 min", value: "50" },
              { label: "90 min", value: "90" },
              { label: "Custom", value: "custom" },
            ]}
            value={choice}
            onChange={setChoice}
          />
          {choice === "custom" && (
            <div className="mt-2 flex items-center gap-2">
              <TextInput
                type="number"
                inputMode="numeric"
                value={custom}
                placeholder="30"
                onChange={(e) => setCustom(e.target.value)}
                className="w-24"
              />
              <span className="text-sm" style={{ color: "var(--muted)" }}>
                minutes
              </span>
            </div>
          )}
        </div>
        <label className="mt-3 flex cursor-pointer items-start gap-2">
          <input type="checkbox" checked={stopwatch} onChange={(e) => setStopwatch(e.target.checked)} className="mt-1" />
          <span>
            <span className="text-sm font-semibold">Just track time (stopwatch)</span>
            <span className="block text-xs" style={{ color: "var(--muted)" }}>
              No set length. The clock counts up until you stop it, and the real time goes in your log.
            </span>
          </span>
        </label>
      </section>

      <section>
        <FieldLabel>What would make this feel complete?</FieldLabel>
        <TextInput value={deliverable} placeholder="It feels complete when..." onChange={(e) => setDeliverable(e.target.value)} />
      </section>

      <section>
        <FieldLabel>How's your energy right now?</FieldLabel>
        <Segmented<Energy>
          options={ENERGY_LEVELS.map((e) => ({ label: energyLabel(e), value: e }))}
          value={energy}
          onChange={setEnergy}
        />
      </section>

      <div className="mt-auto pt-2">
        <div className="flex justify-center">
          <PrimaryButton onClick={start} disabled={!canStart}>
            Let's get into it
          </PrimaryButton>
        </div>
      </div>
    </Screen>
  );
}
