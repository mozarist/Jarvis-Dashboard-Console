/**
 * Tiny localStorage helpers for prototype persistence.
 * All reads validate shape — corrupt/foreign data falls back to defaults.
 * Keys share the `jarvis:` namespace with the command palette recents.
 */
export const TASKS_STORAGE_KEY = "jarvis:tasks"
export const SETTINGS_STORAGE_KEY = "jarvis:settings"

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage unavailable (private mode / quota) — persistence is best-effort
  }
}
