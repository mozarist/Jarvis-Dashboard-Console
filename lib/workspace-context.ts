/**
 * Workspace-context snapshot for the brain (Module 24). The system prompt is
 * built server-side (`lib/harvey-server.ts`), but Tasks/schedule live in the
 * browser (localStorage + mock data), so the client assembles a compact
 * snapshot per turn and the chat proxy injects it. Client-safe module:
 * no Phosphor imports, no server env — safe anywhere.
 */
import { TASKS_STORAGE_KEY, readJson } from "@/lib/local-store"
import type { Task } from "@/lib/mock/workspace"

const MAX_TASKS = 6
const MAX_SCHEDULE = 5

const priorityRank: Record<Task["priority"], number> = {
  high: 0,
  medium: 1,
  low: 2,
}

function isTask(x: unknown): x is Task {
  if (!x || typeof x !== "object") return false
  const t = x as Partial<Task>
  return (
    typeof t.id === "string" &&
    typeof t.title === "string" &&
    typeof t.project === "string" &&
    typeof t.due === "string" &&
    (t.priority === "low" ||
      t.priority === "medium" ||
      t.priority === "high") &&
    (t.status === "todo" || t.status === "in-progress" || t.status === "done")
  )
}

/** Reads the user's tasks from local storage (validated; corrupt → []). */
export function readTasks(): Task[] {
  const raw = readJson<unknown>(TASKS_STORAGE_KEY, [])
  if (!Array.isArray(raw)) return []
  return raw.filter(isTask)
}

/** Compact, prompt-ready snapshot of what's active right now. Active tasks
 *  (not done) sorted by priority, then the day's schedule. Empty string when
 *  there's nothing to say — the proxy then skips injection entirely. */
export function buildWorkspaceContext(
  tasks: Task[],
  schedule: Array<{ time: string; title: string; meta: string }>
): string {
  const active = tasks
    .filter((t) => t.status !== "done")
    .sort(
      (a, b) =>
        priorityRank[a.priority] - priorityRank[b.priority] ||
        (a.status === "in-progress" ? -1 : 1) -
          (b.status === "in-progress" ? -1 : 1)
    )
    .slice(0, MAX_TASKS)

  const lines: string[] = []
  if (active.length > 0) {
    const done = tasks.filter((t) => t.status === "done").length
    lines.push(
      `Tasks aktif (${active.length} terbuka${done > 0 ? `, ${done} selesai` : ""}):`
    )
    for (const t of active) {
      const flags = [
        t.priority === "high" ? "prioritas tinggi" : null,
        t.status === "in-progress" ? "sedang dikerjakan" : null,
      ].filter(Boolean)
      lines.push(
        `- ${t.title} (${t.project}, jatuh tempo ${t.due}${flags.length ? `, ${flags.join(", ")}` : ""})`
      )
    }
  }

  const today = schedule.slice(0, MAX_SCHEDULE)
  if (today.length > 0) {
    lines.push("Jadwal hari ini:")
    for (const s of today) {
      lines.push(`- ${s.time} ${s.title} — ${s.meta}`)
    }
  }

  return lines.join("\n")
}

/** Snapshot from this browser's stored tasks + the day's schedule. */
export function currentWorkspaceContext(
  schedule: Array<{ time: string; title: string; meta: string }>
): string {
  return buildWorkspaceContext(readTasks(), schedule)
}
