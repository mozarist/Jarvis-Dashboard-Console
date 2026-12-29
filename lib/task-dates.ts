/**
 * Task due-date helpers (Module 25). `due` is an ISO date (`YYYY-MM-DD`) or
 * "" for none. Pure + client-safe: no icon imports, no storage — callers pass
 * tasks in. Legacy free-text dues ("Today · 12:00", "Tomorrow", "Fri") are
 * migrated once on read.
 */
import type { Task } from "@/lib/mock/workspace"

export type DueBucket = "overdue" | "today" | "upcoming" | "none"

export function todayISO(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function addDaysISO(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00`)
  date.setDate(date.getDate() + days)
  return todayISO(date)
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/

/** Migrates a legacy free-text due to ISO. "Today…"/"Tomorrow"/weekday names
 *  map relative to today; anything unrecognized becomes "" (no due). */
export function migrateDue(due: string, now = new Date()): string {
  if (ISO_RE.test(due)) return due
  const today = todayISO(now)
  const lower = due.toLowerCase()
  if (lower.startsWith("today")) return today
  if (lower.startsWith("tomorrow")) return addDaysISO(today, 1)
  const weekdays: Record<string, number> = {
    sun: 0,
    mon: 1,
    tue: 2,
    wed: 3,
    thu: 4,
    fri: 5,
    sat: 6,
  }
  const key = lower.slice(0, 3)
  if (key in weekdays) {
    const target = weekdays[key]
    const current = now.getDay()
    let delta = (target - current + 7) % 7
    if (delta === 0) delta = 7 // same weekday name → next week, not today
    return addDaysISO(today, delta)
  }
  return ""
}

export function dueBucket(task: Task, now = new Date()): DueBucket {
  if (task.status === "done") return "none"
  if (!task.due) return "none"
  const today = todayISO(now)
  if (task.due < today) return "overdue"
  if (task.due === today) return "today"
  return "upcoming"
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

/** Sortable deadline key: date + time (time defaults to end-of-day). */
export function dueKey(task: Task): string {
  if (!task.due) return ""
  return `${task.due}T${task.dueTime || "23:59"}`
}

/** Migrates a legacy "Today · 12:00" due into date + optional time. */
export function migrateDueTime(task: Task): Task {
  const m = task.due.match(/(\d{1,2}:\d{2})/)
  if (!m || task.dueTime) return task
  const time = m[1].padStart(5, "0")
  return { ...task, dueTime: time }
}

/** Human label (English): "Overdue · 12 Jan · 14:00", "Today · 12:00",
 *  "Tomorrow · 30 Dec", "12 Jan", "No due date". */
export function formatDue(task: Task, now = new Date()): string {
  if (!task.due) return "No due date"
  const date = new Date(`${task.due}T12:00:00`)
  if (Number.isNaN(date.getTime())) return "No due date"
  const label = `${date.getDate()} ${MONTHS[date.getMonth()]}`
  const time = task.dueTime ? ` · ${task.dueTime}` : ""
  const today = todayISO(now)
  if (task.due === today) return `Today${time ? ` · ${task.dueTime}` : ""}`
  if (task.due === addDaysISO(today, 1)) return `Tomorrow · ${label}${time}`
  if (task.due < today) return `Overdue · ${label}${time}`
  return `${label}${time}`
}

const bucketRank: Record<DueBucket, number> = {
  overdue: 0,
  today: 1,
  upcoming: 2,
  none: 3,
}

const priorityRank: Record<Task["priority"], number> = {
  high: 0,
  medium: 1,
  low: 2,
}

/** Display order: not-done first (overdue → today → upcoming → none, within
 *  bucket by deadline datetime then priority), done last. */
export function sortTasks(tasks: Task[], now = new Date()): Task[] {
  return [...tasks].sort((a, b) => {
    const aDone = a.status === "done"
    const bDone = b.status === "done"
    if (aDone !== bDone) return aDone ? 1 : -1
    const bucketDiff =
      bucketRank[dueBucket(a, now)] - bucketRank[dueBucket(b, now)]
    if (bucketDiff !== 0) return bucketDiff
    const dueDiff = dueKey(a).localeCompare(dueKey(b))
    if (dueDiff !== 0) return dueDiff
    return priorityRank[a.priority] - priorityRank[b.priority]
  })
}
