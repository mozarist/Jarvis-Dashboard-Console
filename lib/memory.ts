/**
 * Harvey memory (Module 26) — real, persisted memory entries.
 *
 * Two write paths, one storage:
 * - manual: user adds/edits/deletes from the Memory page (or the
 *   "Ingat ini" button on a chat message)
 * - auto: the brain extracts durable facts from each turn server-side
 *   (`/api/memory/extract`); the client just persists what comes back.
 *
 * Entries are injected into the system prompt every turn (see
 * `buildMemoryContext` in workspace-context) capped by count/chars so
 * memory can never blow the prompt budget. Client-safe: no icons, no env.
 */
import { MEMORY_STORAGE_KEY, readJson, writeJson } from "@/lib/local-store"

export const MEMORY_CATEGORIES = [
  "Preference",
  "Project",
  "People",
  "Decision",
  "Reminder",
] as const

export type MemoryCategory = (typeof MEMORY_CATEGORIES)[number]

export type MemoryEntry = {
  id: string
  title: string
  body: string
  category: MemoryCategory
  /** ms epoch — real timestamp now (seed used "2d ago"; see normalize). */
  savedAt: number
  /** How it arrived: manual page/button vs. auto-extract vs. seed. */
  source: "manual" | "auto" | "seed"
}

const MAX_ENTRIES = 200
const MAX_TITLE = 120
const MAX_BODY = 600

function isEntry(x: unknown): x is MemoryEntry {
  if (!x || typeof x !== "object") return false
  const e = x as Partial<MemoryEntry>
  return (
    typeof e.id === "string" &&
    typeof e.title === "string" &&
    typeof e.body === "string" &&
    (MEMORY_CATEGORIES as readonly string[]).includes(e.category ?? "") &&
    typeof e.savedAt === "number" &&
    (e.source === "manual" || e.source === "auto" || e.source === "seed")
  )
}

/** Seed (first run only): the old mock entries, converted to real timestamps
 *  relative to now so the page keeps its content until the user edits it. */
function seedEntries(): MemoryEntry[] {
  const day = 86400000
  const now = Date.now()
  return [
    {
      id: "mem1",
      title: "Focus blocks after 18:00",
      body: "Prefers deep work in the evening; mornings are for meetings and planning.",
      category: "Preference",
      savedAt: now - 2 * day,
      source: "seed",
    },
    {
      id: "mem2",
      title: "Sidebar collapse decision",
      body: "Chose icon-collapse with drag-to-resize over offcanvas; width persists via cookie.",
      category: "Decision",
      savedAt: now - 1 * day,
      source: "seed",
    },
    {
      id: "mem3",
      title: "Design sync attendees",
      body: "Maya (design lead), Tomas (eng), you. Notes land in Memory after each sync.",
      category: "People",
      savedAt: now - 3 * day,
      source: "seed",
    },
    {
      id: "mem4",
      title: "jarvis-dashboard stack",
      body: "Next 16 + Base UI + Tailwind v4. No backend yet; mock data only.",
      category: "Project",
      savedAt: now - 5 * day,
      source: "seed",
    },
    {
      id: "mem5",
      title: "Call mom Sunday",
      body: "Weekly check-in, Sunday afternoon.",
      category: "Reminder",
      savedAt: now - 7 * day,
      source: "seed",
    },
    {
      id: "mem6",
      title: "Brief tone: concise",
      body: "Prefers 30-second briefs; expand only when asked.",
      category: "Preference",
      savedAt: now - 7 * day,
      source: "seed",
    },
  ]
}

/** Validated read; first run seeds (and persists) so the page isn't empty. */
export function readMemory(): MemoryEntry[] {
  const raw = readJson<unknown>(MEMORY_STORAGE_KEY, null)
  if (raw === null) {
    const seed = seedEntries()
    writeJson(MEMORY_STORAGE_KEY, seed)
    return seed
  }
  if (!Array.isArray(raw)) return []
  return raw.filter(isEntry).slice(0, MAX_ENTRIES)
}

export function writeMemory(entries: MemoryEntry[]): void {
  writeJson(MEMORY_STORAGE_KEY, entries.slice(0, MAX_ENTRIES))
}

export function makeEntry(partial: {
  title: string
  body: string
  category: MemoryCategory
  source: MemoryEntry["source"]
}): MemoryEntry {
  const title = partial.title.trim().slice(0, MAX_TITLE)
  const body = partial.body.trim().slice(0, MAX_BODY)
  return {
    id: `mem-${Date.now()}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    title: title || body.slice(0, MAX_TITLE) || "Memory",
    body,
    category: partial.category,
    savedAt: Date.now(),
    source: partial.source,
  }
}

/** Dedup key for auto-extract: normalized title. */
export function memoryKey(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, " ")
}

/** Merge auto-extracted facts into the list: known titles update in place,
 *  new titles prepend. Returns the merged list + how many were new. */
export function mergeExtracted(
  existing: MemoryEntry[],
  facts: Array<{ title: string; body: string; category: MemoryCategory }>
): { entries: MemoryEntry[]; added: number } {
  const byKey = new Map(existing.map((e) => [memoryKey(e.title), e]))
  let added = 0
  const fresh: MemoryEntry[] = []
  for (const f of facts) {
    const key = memoryKey(f.title)
    const hit = byKey.get(key)
    if (hit) {
      const i = existing.indexOf(hit)
      existing[i] = {
        ...hit,
        body: f.body.slice(0, MAX_BODY),
        savedAt: Date.now(),
      }
    } else {
      fresh.push(makeEntry({ ...f, source: "auto" }))
      added += 1
    }
  }
  return { entries: [...fresh, ...existing].slice(0, MAX_ENTRIES), added }
}

/** Human relative time for the page ("2d ago", "3h ago", "just now"). */
export function formatSaved(ts: number): string {
  const diff = Date.now() - ts
  if (diff < 60_000) return "just now"
  const min = Math.floor(diff / 60_000)
  if (min < 60) return `${min}m ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h ago`
  const d = Math.floor(hr / 24)
  if (d < 7) return `${d}d ago`
  const w = Math.floor(d / 7)
  return `${w}w ago`
}

/** Cap for prompt injection: newest first, hard char budget. */
export const MEMORY_CONTEXT_MAX_ENTRIES = 12
export const MEMORY_CONTEXT_MAX_CHARS = 1400

export function memoryContextLines(entries: MemoryEntry[]): string[] {
  const sorted = [...entries].sort((a, b) => b.savedAt - a.savedAt)
  const lines: string[] = []
  let budget = MEMORY_CONTEXT_MAX_CHARS
  for (const e of sorted.slice(0, MEMORY_CONTEXT_MAX_ENTRIES)) {
    const line = `- [${e.category}] ${e.title}: ${e.body}`
    if (line.length > budget) break
    budget -= line.length + 1
    lines.push(line)
  }
  return lines
}
