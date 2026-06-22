import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { PrimaryButton, Screen, SecondaryButton } from "./components";

export function Done({ logPath, onAgain }: { logPath: string; onAgain: () => void }) {
  const isError = logPath.startsWith("ERROR:");

  async function reveal() {
    try {
      await revealItemInDir(logPath);
    } catch {
      // best-effort; the path is shown on screen regardless
    }
  }

  return (
    <Screen>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <span className="text-5xl" style={{ color: isError ? "var(--warn)" : "var(--done)" }}>
          {isError ? "⚠" : "✓"}
        </span>
        <h2 className="font-display text-2xl">{isError ? "Hmm, I couldn't save that one" : "All logged. Nice work today."}</h2>
        <p className="max-w-xs break-all text-xs" style={{ color: "var(--muted)" }}>
          {logPath}
        </p>
        {!isError && (
          <SecondaryButton onClick={reveal}>Show the log file</SecondaryButton>
        )}
      </div>
      <div className="flex justify-center pt-2">
        <PrimaryButton onClick={onAgain}>Go again</PrimaryButton>
      </div>
    </Screen>
  );
}
