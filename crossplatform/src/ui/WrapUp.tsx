import { useState } from "react";
import type { EngineState } from "../core/session";
import type { Energy } from "../core/types";
import { ENERGY_LEVELS, energyLabel } from "../core/types";
import { FieldLabel, PrimaryButton, Screen, Segmented, SecondaryButton, TextArea, TextInput } from "./components";

export interface WrapUpFields {
  completedTasks: string[];
  otherDelivered: string;
  nextStep: string;
  energyEnd: Energy;
  reflection: string;
}

export function WrapUp({
  state,
  onFinish,
  onStartAnother,
}: {
  state: EngineState;
  onFinish: (fields: WrapUpFields) => void;
  onStartAnother: () => void;
}) {
  const tasks = state.session?.tasks ?? [];
  const goal = state.session?.goal ?? "";
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [others, setOthers] = useState<string[]>([]);
  const [nextStep, setNextStep] = useState("");
  const [energy, setEnergy] = useState<Energy>("medium");
  const [reflection, setReflection] = useState("");
  const [saving, setSaving] = useState(false);

  function finish() {
    setSaving(true);
    onFinish({
      completedTasks: tasks.filter((t) => checked[t]),
      otherDelivered: others.map((o) => o.trim()).filter(Boolean).join("; "),
      nextStep: nextStep.trim(),
      energyEnd: energy,
      reflection: reflection.trim(),
    });
  }

  return (
    <Screen>
      <div>
        <h2 className="font-display text-2xl">Nice work!</h2>
        {goal && (
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            You sat down to: {goal}
          </p>
        )}
      </div>

      <section>
        <FieldLabel>So, what did you actually get done?</FieldLabel>
        <div className="flex flex-col gap-2">
          {tasks.map((t) => (
            <label key={t} className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={!!checked[t]} onChange={(e) => setChecked((p) => ({ ...p, [t]: e.target.checked }))} />
              <span>{t}</span>
            </label>
          ))}
          {others.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <TextInput
                value={o}
                placeholder="Something else you got done"
                onChange={(e) => setOthers((p) => p.map((v, idx) => (idx === i ? e.target.value : v)))}
              />
              <button onClick={() => setOthers((p) => p.filter((_, idx) => idx !== i))} aria-label="Remove this row." title="Remove this row." style={{ color: "var(--muted)" }}>
                −
              </button>
            </div>
          ))}
          <button onClick={() => setOthers((p) => [...p, ""])} className="self-start text-sm font-semibold" style={{ color: "var(--accent)" }}>
            + Other
          </button>
        </div>
      </section>

      <section>
        <FieldLabel>What's next on your mind?</FieldLabel>
        <TextInput value={nextStep} placeholder="I'm planning to..." onChange={(e) => setNextStep(e.target.value)} />
      </section>

      <section>
        <FieldLabel>How's the energy now?</FieldLabel>
        <Segmented<Energy> options={ENERGY_LEVELS.map((e) => ({ label: energyLabel(e), value: e }))} value={energy} onChange={setEnergy} />
      </section>

      <section>
        <FieldLabel>Anything you want to jot down before you log off? (optional)</FieldLabel>
        <TextArea rows={2} value={reflection} placeholder="A line of reflection, or leave it blank" onChange={(e) => setReflection(e.target.value)} />
      </section>

      <div className="mt-auto flex justify-center gap-3 pt-2">
        <SecondaryButton onClick={onStartAnother}>Start another session</SecondaryButton>
        <PrimaryButton onClick={finish} disabled={saving}>
          Save and finish
        </PrimaryButton>
      </div>
    </Screen>
  );
}
