// Session-log file writing via the Tauri fs plugin. Mirrors SessionStore.swift:
// writes Markdown to <Documents>/study-log/YYYY/MM/YYYY-MM-DD-HHMM.md so logs
// stay interchangeable with the macOS app and the study-with-me skill.

import { BaseDirectory, mkdir, writeTextFile } from "@tauri-apps/plugin-fs";
import { documentDir, join } from "@tauri-apps/api/path";
import type { Session } from "../core/types";
import { buildMarkdown, logRelativePath } from "../core/logFormat";

const ROOT = "study-log";

/// Write the finished session. Returns the absolute path on success, or a
/// string starting with "ERROR:" on failure (the Done screen renders either).
export async function writeSessionLog(session: Session): Promise<string> {
  const rel = logRelativePath(session); // YYYY/MM/file.md
  const dirRel = rel.slice(0, rel.lastIndexOf("/")); // YYYY/MM
  const body = buildMarkdown(session);

  try {
    await mkdir(`${ROOT}/${dirRel}`, { baseDir: BaseDirectory.Document, recursive: true });
    await writeTextFile(`${ROOT}/${rel}`, body, { baseDir: BaseDirectory.Document });
    // Best-effort absolute path for display.
    try {
      const docs = await documentDir();
      return await join(docs, ROOT, rel);
    } catch {
      return `~/Documents/${ROOT}/${rel}`;
    }
  } catch (e) {
    return `ERROR: ${e instanceof Error ? e.message : String(e)}`;
  }
}
