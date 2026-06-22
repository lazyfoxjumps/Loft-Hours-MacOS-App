import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

/// mm:ss, or h:mm:ss past an hour (for long stopwatch runs).
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

/// The circular countdown ring (TimerView's progress ring). progress is 0..1.
export function Ring({
  progress,
  size,
  color,
  children,
}: {
  progress: number;
  size: number;
  color: string;
  children: ReactNode;
}) {
  const stroke = Math.max(6, size * 0.045);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.max(0, Math.min(1, progress)));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-border)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.2s linear, stroke 0.3s ease" }}
        />
      </svg>
      <div className="z-10 flex flex-col items-center">{children}</div>
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="rounded-full px-6 py-3 text-sm font-semibold transition disabled:opacity-40"
      style={{ background: "var(--accent)", color: "var(--background)" }}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="rounded-full px-6 py-3 text-sm font-semibold transition"
      style={{ background: "var(--surface)", color: "var(--foreground)", border: "1px solid var(--surface-border)" }}
    >
      {children}
    </button>
  );
}

/// A round icon control (timer transport buttons).
export function IconButton({
  label,
  onClick,
  primary,
  size = 48,
  children,
}: {
  label: string;
  onClick?: () => void;
  primary?: boolean;
  size?: number;
  children: ReactNode;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid place-items-center rounded-full transition"
      style={{
        width: size,
        height: size,
        background: primary ? "var(--accent)" : "var(--surface)",
        color: primary ? "var(--background)" : "var(--foreground)",
        border: primary ? "none" : "1px solid var(--surface-border)",
      }}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div
      className="flex gap-1 rounded-full p-1"
      style={{ background: "var(--surface)", border: "1px solid var(--surface-border)" }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            onClick={() => onChange(o.value)}
            className="flex-1 rounded-full px-3 py-1.5 text-sm font-semibold transition"
            style={{
              background: active ? "var(--accent)" : "transparent",
              color: active ? "var(--background)" : "var(--muted)",
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return <div className="mb-2 text-sm font-semibold">{children}</div>;
}

const inputStyle = {
  background: "var(--surface)",
  border: "1px solid var(--surface-border)",
  color: "var(--foreground)",
} as const;

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={"w-full rounded-xl px-3 py-2.5 text-sm outline-none placeholder:opacity-50 " + (props.className ?? "")}
      style={inputStyle}
    />
  );
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={"w-full rounded-xl px-3 py-2.5 text-sm outline-none placeholder:opacity-50 resize-none " + (props.className ?? "")}
      style={inputStyle}
    />
  );
}

/// A vertically-scrolling screen container with consistent padding.
export function Screen({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex h-full w-full max-w-md flex-col gap-5 overflow-y-auto px-6 py-7">{children}</div>;
}
