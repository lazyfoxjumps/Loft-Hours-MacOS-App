// Local notifications via the Tauri notification plugin: toast on Windows,
// Notification Center on macOS. Replaces Notifier.swift / NotificationRouter.swift.

import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from "@tauri-apps/plugin-notification";

let granted = false;

/// Ask once at startup (mirrors SessionController.requestNotificationAuthorization).
export async function ensureNotificationPermission(): Promise<void> {
  try {
    granted = await isPermissionGranted();
    if (!granted) {
      const result = await requestPermission();
      granted = result === "granted";
    }
  } catch {
    granted = false; // notifications just won't sound; never block the loop
  }
}

export function notify(body: string, title = "Loft Hours"): void {
  if (!granted) return;
  try {
    sendNotification({ title, body });
  } catch {
    // best-effort
  }
}
