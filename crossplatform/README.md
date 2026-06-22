# Loft Hours — cross-platform (Tauri)

A cross-platform build of Loft Hours that runs on **Windows and macOS** from one
codebase. It lives on the `cross-platform` branch and in this `crossplatform/`
subfolder; the native Swift app on `main` is **untouched**.

This is an **MVP**: the core focus loop only — intake → timer → chimes → break
check-in → wrap-up → local Markdown log, plus the 7 themes and a system tray.
Reminders, routines, Your Day timeline, Google Calendar, app-wrangling, and the
Focus/DND toggle are deferred.

## Why Tauri
Web UI (React + Vite + TypeScript + Tailwind) in a tiny Rust shell. One codebase
for both desktops, real system tray + toast notifications, small native binaries.

## Layout
```
src/
  core/      Pure TypeScript ported from the Swift app. No platform imports.
             session.ts  (SessionController), themes.ts (Theme), messages.ts
             (Messages), logFormat.ts (SessionStore), types.ts (Session).
             Unit-tested: *.test.ts.
  platform/  The ONLY place Tauri/Web APIs are touched (the adapter seam):
             audio.ts (Web Audio chimes ~ Chimer), notify.ts (toast),
             store.ts (settings), fs.ts (Markdown log write).
  ui/        React screens: Intake, Timer, Break, WrapUp, Done + App shell.
src-tauri/   Rust shell: window, system tray (~ MenuBarExtra), plugin wiring.
```
Keeping `core/` pure means the ported logic is unit-tested with a fake clock and
a future Linux/web target is essentially free.

## Develop (macOS or Windows)
```
npm install
npm run tauri dev       # live app
npx vitest run src/core # core logic tests
npm run build           # web build + tsc typecheck
```

## Build installers
`npm run tauri build` produces a bundle for the OS you run it on. There is no
clean Mac→Windows cross-compile, so the **Windows `.msi`/`.exe` is produced by
CI** (`.github/workflows/build.yml`, macOS + Windows matrix). Smoke-test the
Windows build on a Windows machine or VM.

## Parity notes
- Session logs use the same `study-log/YYYY/MM/YYYY-MM-DD-HHMM.md` format and
  frontmatter as the macOS app, so logs stay interchangeable.
- Chime note sequences match `Chimer.swift` (C5/E5 halfway, E5/G5 last minute,
  C5/E5/G5 complete). Fonts (Nunito, Gaegu) and the wordmark are the bundled
  originals copied from `Resources/`.
- Copy is taken verbatim from `Models/Messages.swift` and the view files; voice
  follows `docs/VOICE-AND-TONE.md`.
