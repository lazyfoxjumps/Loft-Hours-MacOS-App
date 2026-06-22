// The 7 curated palettes + luminance-derived chrome, ported from
// Models/Theme.swift. Pure: resolves a preset into the CSS custom-property
// values the UI paints with. Mirrors the original timer-template.html script.

export interface ThemePreset {
  id: string;
  name: string;
  accent: string;
  background: string;
  warn: string;
  breakHex: string;
  done: string;
  activity: string;
}

/// The seven curated palettes (2026-06 redesign): four dark, three light.
export const THEMES: ThemePreset[] = [
  { id: "dark-academia", name: "Dark Academia", accent: "A38860", background: "031100", warn: "390517", breakHex: "18302B", done: "EDEDED", activity: "6FA08C" },
  { id: "light-academia", name: "Light Academia", accent: "8A4B32", background: "EADFC6", warn: "8B7A4D", breakHex: "3E4A2E", done: "4A3526", activity: "5C7A9E" },
  { id: "candlelit-nocturne", name: "Candlelit Nocturne", accent: "C9A86A", background: "0C1424", warn: "3E5C8A", breakHex: "C7BCA8", done: "E8E2D4", activity: "A86A7B" },
  { id: "monochrome-magic", name: "Monochrome Magic", accent: "B8AA9A", background: "1C1C1B", warn: "6A5D50", breakHex: "979086", done: "C8C0B0", activity: "7E9479" },
  { id: "modern-minimalist", name: "Modern Minimalist", accent: "5B4738", background: "ECE6D6", warn: "B59C7D", breakHex: "9A9398", done: "C2C1A8", activity: "6B7FA3" },
  { id: "forest-cottagecore", name: "Forest Cottagecore", accent: "6E8C50", background: "2C2010", warn: "C9B594", breakHex: "354B26", done: "E6DAC6", activity: "B07A8C" },
  { id: "linen-latte", name: "Linen & Latte", accent: "87674C", background: "F2E2CF", warn: "B58F62", breakHex: "C6A98A", done: "3E322A", activity: "7C9070" },
];

/// New users land on Light Academia (Theme.swift `default`).
export const DEFAULT_THEME_ID = "light-academia";

export function themeById(id: string): ThemePreset {
  return THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === DEFAULT_THEME_ID) ?? THEMES[0];
}

function channels255(hex: string): [number, number, number] {
  let s = hex.trim();
  if (s.startsWith("#")) s = s.slice(1);
  if (s.length === 3) s = s.split("").map((c) => c + c).join("");
  const n = parseInt(s, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

/// WCAG relative luminance (Color.relativeLuminance in Theme.swift).
function relativeLuminance(hex: string): number {
  const [r, g, b] = channels255(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = channels255(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/// The resolved CSS-variable values for a theme. Same threshold (0.55) and
/// derived foreground/muted/surface values as Palette.init in Theme.swift.
export interface ResolvedTheme {
  isLight: boolean;
  vars: Record<string, string>;
}

export function resolveTheme(preset: ThemePreset): ResolvedTheme {
  const isLight = relativeLuminance(preset.background) > 0.55;
  const foreground = isLight ? "#2a1f15" : "#e2e8f0";
  const muted = isLight ? rgba("2a1f15", 0.55) : "#94a3b8";
  const surface = isLight ? rgba("281e14", 0.06) : "rgba(255,255,255,0.06)";
  const surfaceBorder = isLight ? rgba("281e14", 0.14) : "rgba(255,255,255,0.12)";

  return {
    isLight,
    vars: {
      "--accent": `#${preset.accent}`,
      "--background": `#${preset.background}`,
      "--warn": `#${preset.warn}`,
      "--break": `#${preset.breakHex}`,
      "--done": `#${preset.done}`,
      "--activity": `#${preset.activity}`,
      "--foreground": foreground,
      "--muted": muted,
      "--surface": surface,
      "--surface-border": surfaceBorder,
    },
  };
}
