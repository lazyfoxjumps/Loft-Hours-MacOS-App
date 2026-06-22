// Soft synthesized chimes via the Web Audio API. Direct port of Chimer.swift:
// staggered sine bursts (C5/E5 halfway, E5/G5 last minute, C5/E5/G5 complete)
// with a quick attack and exponential decay, so no audio files ship.
// (Chimer.swift itself notes it mirrors "the original timer's WebAudio chime".)

import type { ChimeKind } from "../core/types";

const FREQS: Record<ChimeKind, number[]> = {
  halfway: [523.25, 659.25],
  lastMinute: [659.25, 783.99],
  complete: [523.25, 659.25, 783.99],
};

const STAGGER = 0.16; // seconds between note onsets
const NOTE_DUR = 0.5; // seconds per note
const ATTACK = 0.03; // seconds
const PEAK = 0.18;

let ctx: AudioContext | null = null;

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

/// Call once from a user gesture (the Start button) so the browser/webview
/// lets us play audio later without interaction.
export function primeAudio(): void {
  const c = context();
  if (c && c.state === "suspended") void c.resume();
}

export function playChime(kind: ChimeKind): void {
  const c = context();
  if (!c) return;
  if (c.state === "suspended") void c.resume();

  const freqs = FREQS[kind];
  const now = c.currentTime;

  freqs.forEach((freq, idx) => {
    const t0 = now + idx * STAGGER;
    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(PEAK, t0 + ATTACK);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + NOTE_DUR);

    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + NOTE_DUR);
  });
}
