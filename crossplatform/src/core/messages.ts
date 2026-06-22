// All spoken-to-you copy, ported verbatim from Models/Messages.swift.
// Voice: a study-with-me friend in the room with you. Short, second person,
// no em/en dashes. See docs/VOICE-AND-TONE.md. Do not paraphrase these.

export const blockComplete = [
  "That's a block done. Proud of you. Go stretch.",
  "Block in the bag. Take your break, you earned it.",
  "One block down. Breathe, hydrate, come on back.",
  "You showed up and did the thing. Break time.",
  "Nice work in there. Step away for a sec, I've got the timer.",
];

export const halfway = [
  "Halfway there. You're doing great, keep going.",
  "Right in the middle of it. Stay with me.",
  "Halfway mark. Look at you go.",
  "You're cruising. Half done already.",
];

export const lastMinute = [
  "About a minute left. Land the thought, don't start a new one.",
  "Final minute. Bring it in for a soft landing.",
  "Almost there, roughly a minute. You've got this.",
  "One minute to go. Wrap up where you are, no rush.",
];

export const breakOver = [
  "Break's done. Ready when you are, no pressure.",
  "That's the break. Come back when you're set, I saved your spot.",
  "Rest's over. Let's pick it back up together.",
  "Whenever you're ready, I'm right here.",
];

export const breakReminders = [
  "Drink some water, seriously.",
  "Stand up and give those legs a stretch.",
  "Look at something far away for twenty seconds, your eyes will thank you.",
  "Roll your shoulders back and unclench that jaw.",
  "Take a couple slow breaths. In, and out.",
  "Rest your eyes for a sec, you've been staring.",
  "Sip some water and wiggle your fingers loose.",
];

/// A random line from the pool, for cues that should feel fresh each time.
export function pick(pool: string[]): string {
  return pool[Math.floor(Math.random() * pool.length)] ?? "";
}

/// The between-breaks reminder shown under the break timer, cycling by block
/// so each break feels a little different (SessionController.currentReminder).
export function breakReminderFor(blocks: number): string {
  const idx = Math.max(0, blocks - 1) % breakReminders.length;
  return breakReminders[idx];
}
