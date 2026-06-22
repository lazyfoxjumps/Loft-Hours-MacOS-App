import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { resolveTheme, THEMES, themeById } from "../core/themes";
import { ensureNotificationPermission } from "../platform/notify";
import { writeSessionLog } from "../platform/fs";
import { loadSettings, saveSetting } from "../platform/store";
import { useEngine } from "./useEngine";
import { Intake } from "./Intake";
import { Timer } from "./Timer";
import { Break } from "./Break";
import { WrapUp, type WrapUpFields } from "./WrapUp";
import { Done } from "./Done";
import { PrimaryButton, Screen, TextInput } from "./components";

function applyTheme(id: string) {
  const { vars } = resolveTheme(themeById(id));
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
}

export default function App() {
  const { engine, state } = useEngine();
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(true);
  const [name, setName] = useState("");
  const [themeId, setThemeId] = useState("light-academia");
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    void ensureNotificationPermission();
    void (async () => {
      const s = await loadSettings();
      setName(s.name);
      setThemeId(s.themeId);
      setOnboarded(s.onboarded);
      applyTheme(s.themeId);
      setReady(true);
    })();
    const un = listen("tray://new-block", () => engine.reset());
    return () => {
      void un.then((f) => f());
    };
  }, [engine]);

  function pickTheme(id: string) {
    setThemeId(id);
    applyTheme(id);
    void saveSetting("themeId", id);
  }

  function finishOnboarding(n: string) {
    const trimmed = n.trim();
    setName(trimmed);
    setOnboarded(true);
    void saveSetting("name", trimmed);
    void saveSetting("onboarded", true);
  }

  async function onFinish(fields: WrapUpFields) {
    const finished = engine.completeWrapUp(fields);
    if (!finished) {
      engine.reset();
      return;
    }
    const path = await writeSessionLog(finished);
    engine.markDone(path);
  }

  if (!ready) return null;
  if (!onboarded) return <NameStep onContinue={finishOnboarding} />;
  if (showSettings) return <SettingsPanel name={name} themeId={themeId} onName={(n) => { setName(n); void saveSetting("name", n); }} onTheme={pickTheme} onClose={() => setShowSettings(false)} />;

  switch (state.phase.kind) {
    case "intake":
      return <Intake engine={engine} name={name} onOpenSettings={() => setShowSettings(true)} />;
    case "running":
      return <Timer engine={engine} state={state} />;
    case "breakTime":
      return <Break engine={engine} state={state} />;
    case "wrapUp":
      return <WrapUp state={state} onFinish={onFinish} onStartAnother={() => engine.discardAndRestart()} />;
    case "done":
      return <Done logPath={state.phase.logPath} onAgain={() => engine.reset()} />;
  }
}

function NameStep({ onContinue }: { onContinue: (name: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <Screen>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <img src="/wordmark.svg" alt="Loft Hours" className="h-12 w-auto" />
        <h2 className="font-display text-2xl">What should I call you?</h2>
        <TextInput
          value={value}
          placeholder="Type your name"
          maxLength={20}
          className="max-w-xs text-center"
          onChange={(e) => setValue(e.target.value)}
        />
        <PrimaryButton onClick={() => onContinue(value)} disabled={value.trim().length === 0}>
          Continue
        </PrimaryButton>
      </div>
    </Screen>
  );
}

function SettingsPanel({
  name,
  themeId,
  onName,
  onTheme,
  onClose,
}: {
  name: string;
  themeId: string;
  onName: (n: string) => void;
  onTheme: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <Screen>
      <header className="flex items-center justify-between">
        <h2 className="font-display text-2xl">Settings</h2>
        <button onClick={onClose} className="text-sm font-semibold" style={{ color: "var(--accent)" }}>
          Done
        </button>
      </header>

      <section>
        <p className="mb-2 text-sm font-semibold">What should I call you?</p>
        <TextInput value={name} placeholder="Type your name" maxLength={20} onChange={(e) => onName(e.target.value)} />
      </section>

      <section>
        <p className="mb-2 text-sm font-semibold">Pick your look</p>
        <div className="grid grid-cols-2 gap-2">
          {THEMES.map((t) => {
            const active = t.id === themeId;
            return (
              <button
                key={t.id}
                onClick={() => onTheme(t.id)}
                className="flex items-center gap-2 rounded-xl p-2 text-left text-sm transition"
                style={{ border: active ? "2px solid var(--accent)" : "1px solid var(--surface-border)", background: "var(--surface)" }}
              >
                <span className="flex">
                  {[t.accent, t.background, t.warn, t.breakHex, t.done].map((c, i) => (
                    <span key={i} className="h-4 w-4 rounded-full" style={{ background: `#${c}`, marginLeft: i === 0 ? 0 : -4, border: "1px solid var(--surface-border)" }} />
                  ))}
                </span>
                <span>{t.name}</span>
              </button>
            );
          })}
        </div>
      </section>
    </Screen>
  );
}
