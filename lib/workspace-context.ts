/**
 * Workspace-context snapshot for the brain (Module 24). The system prompt is
 * built server-side (`lib/harvey-server.ts`), but Tasks/schedule live in the
 * browser (localStorage + mock data), so the client assembles a compact
 * snapshot per turn and the chat proxy injects it. Client-safe module:
 * no Phosphor imports, no server env — safe anywhere.
 */
import { TASKS_STORAGE_KEY, readJson } from "@/lib/local-store"
import { migrateStatus, type Task } from "@/lib/mock/workspace"
import { memoryContextLines, readMemory } from "@/lib/memory"
import {
  formatDue,
  migrateDue,
  migrateDueTime,
  sortTasks,
} from "@/lib/task-dates"

const MAX_TASKS = 6
const MAX_SCHEDULE = 5

function isTask(x: unknown): x is Task {
  if (!x || typeof x !== "object") return false
  const t = x as Partial<Task> & { status?: unknown }
  const statusOk =
    typeof t.status === "string" &&
    [
      "todo",
      "not-started",
      "ready",
      "in-progress",
      "to-review",
      "done",
    ].includes(t.status)
  return (
    typeof t.id === "string" &&
    typeof t.title === "string" &&
    typeof t.project === "string" &&
    typeof t.due === "string" &&
    (t.priority === "low" ||
      t.priority === "medium" ||
      t.priority === "high") &&
    statusOk
  )
}

/** Reads the user's tasks from local storage (validated; corrupt → []).
 *  Legacy free-text dues are migrated to ISO on read (Module 25). */
export function readTasks(): Task[] {
  const raw = readJson<unknown>(TASKS_STORAGE_KEY, [])
  if (!Array.isArray(raw)) return []
  return raw.filter(isTask).map((t) =>
    migrateDueTime({
      ...t,
      status: migrateStatus(t.status),
      due: migrateDue(t.due),
    })
  )
}

/** Compact, prompt-ready snapshot of what's active right now. Active tasks
 *  (not done) in display order (overdue → today → upcoming), then the day's
 *  schedule. Empty string when there's nothing to say — the proxy then
 *  skips injection entirely. */
export function buildWorkspaceContext(
  tasks: Task[],
  schedule: Array<{ time: string; title: string; meta: string }>
): string {
  const now = new Date()
  const active = sortTasks(
    tasks.filter((t) => t.status !== "done"),
    now
  ).slice(0, MAX_TASKS)

  const lines: string[] = []
  if (active.length > 0) {
    const done = tasks.filter((t) => t.status === "done").length
    lines.push(
      `Tasks aktif (${active.length} terbuka${done > 0 ? `, ${done} selesai` : ""}):`
    )
    for (const t of active) {
      const flags = [
        t.priority === "high" ? "high priority" : null,
        t.status === "in-progress" ? "in progress" : null,
      ].filter(Boolean)
      const subs = t.subtasks ?? []
      const subInfo =
        subs.length > 0
          ? `, subtasks ${subs.filter((s) => s.done).length}/${subs.length} done`
          : ""
      const notes = t.notes?.trim()
        ? ` - notes: ${t.notes.trim().replace(/\s+/g, " ").slice(0, 120)}${
            t.notes.trim().length > 120 ? "…" : ""
          }`
        : ""
      lines.push(
        `- ${t.title} (${t.project}, due ${formatDue(t, now)}${flags.length ? `, ${flags.join(", ")}` : ""}${subInfo})${notes}`
      )
    }
  }

  const today = schedule.slice(0, MAX_SCHEDULE)
  if (today.length > 0) {
    lines.push("Jadwal hari ini:")
    for (const s of today) {
      lines.push(`- ${s.time} ${s.title} - ${s.meta}`)
    }
  }

  return lines.join("\n")
}

/** Memory section (Module 26): what Harvey remembers, newest first,
 *  hard-capped so memory never eats the prompt budget. Empty → no section. */
export function buildMemoryContext(): string {
  const entries = readMemory()
  const lines = memoryContextLines(entries)
  if (lines.length === 0) return ""
  return ["Yang Harvey ingat tentang pengguna:", ...lines].join("\n")
}

/** Snapshot from this browser's stored tasks + the day's schedule + memory. */
export function currentWorkspaceContext(
  schedule: Array<{ time: string; title: string; meta: string }>
): string {
  const parts = [
    buildWorkspaceContext(readTasks(), schedule),
    buildMemoryContext(),
  ]
  return parts.filter(Boolean).join("\n\n")
}
