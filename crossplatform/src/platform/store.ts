// Lightweight settings persistence via the Tauri store plugin (JSON in the app
// config dir). Replaces the UserDefaults-backed ConfigStore.swift for the MVP:
// just the name, theme, onboarding flag, and last-used duration.

import { load, type Store } from "@tauri-apps/plugin-store";
import { DEFAULT_THEME_ID } from "../core/themes";

export interface Settings {
  name: string;
  themeId: string;
  onboarded: boolean;
  lastDurationMin: number;
}

const DEFAULTS: Settings = {
  name: "",
  themeId: DEFAULT_THEME_ID,
  onboarded: false,
  lastDurationMin: 25,
};

let store: Store | null = null;

async function getStore(): Promise<Store | null> {
  try {
    if (!store) store = await load("settings.json");
    return store;
  } catch {
    return null;
  }
}

export async function loadSettings(): Promise<Settings> {
  const s = await getStore();
  if (!s) return { ...DEFAULTS };
  const out: Settings = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS) as (keyof Settings)[]) {
    const v = await s.get(key);
    if (v !== undefined && v !== null) (out as unknown as Record<string, unknown>)[key] = v;
  }
  return out;
}

export async function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]): Promise<void> {
  const s = await getStore();
  if (!s) return;
  await s.set(key, value);
}
