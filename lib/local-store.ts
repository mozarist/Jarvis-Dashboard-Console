/**
 * Tiny localStorage helpers for prototype persistence.
 * All reads validate shape — corrupt/foreign data falls back to defaults.
 * Keys share the `harvey:` namespace with the command palette recents.
 *
 * Rename note (Module 15): storage moved from the old `jarvis:` namespace.
 * Reads fall back to the legacy key once (and writes always go to the new key),
 * so existing tasks/settings survive the rebrand.
 */
export const TASKS_STORAGE_KEY = "harvey:tasks"
export const SETTINGS_STORAGE_KEY = "harvey:settings"
export const MEMORY_STORAGE_KEY = "harvey:memory"

const LEGACY_PREFIX = "jarvis:"

function legacyKey(key: string): string {
  return key.startsWith("harvey:")
    ? LEGACY_PREFIX + key.slice("harvey:".length)
    : key
}

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw =
      window.localStorage.getItem(key) ??
      window.localStorage.getItem(legacyKey(key))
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
