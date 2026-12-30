"use client"

import * as React from "react"
import {
  ArrowRight,
  CalendarBlank,
  Check,
  Circle,
  Clock,
  ClockCounterClockwise,
  Flag,
  FolderOpen,
  HourglassLow,
  LinkSimple,
  ListChecks,
  MagnifyingGlass,
  NoteBlank,
  Play,
  Plus,
  Stack,
  Trash,
  X,
} from "@phosphor-icons/react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import {
  TASK_STATUSES,
  TASK_STATUS_LABEL,
  initialTasks,
  migrateStatus,
  subtaskProgress,
  touchTask,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/mock/workspace"
import { TASKS_STORAGE_KEY, readJson, writeJson } from "@/lib/local-store"
import {
  dueBucket,
  formatDue,
  migrateDue,
  migrateDueTime,
  sortTasks,
} from "@/lib/task-dates"
import { cn } from "@/lib/utils"

/** Theme tactile language (same recipe as every other workspace): soft
 *  ambient drop + top-edge highlight, slightly deeper in dark. Hover barely
 *  firms the shadow up (user: lift was too much) — no movement at all;
 *  columns sit recessed like a tray so cards read as raised. */
const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

const tactileCardHover =
  "hover:shadow-[0_2px_6px_0_rgb(0_0_0/0.06),inset_0_1px_0_0_rgb(255_255_255/0.6)] dark:hover:shadow-[0_2px_6px_0_rgb(0_0_0/0.38),inset_0_1px_0_0_rgb(255_255_255/0.08)]"

const trayColumn =
  "shadow-[inset_0_1px_3px_0_rgb(0_0_0/0.05),inset_0_-1px_0_0_rgb(255_255_255/0.4)] dark:shadow-[inset_0_1px_3px_0_rgb(0_0_0/0.35),inset_0_-1px_0_0_rgb(255_255_255/0.04)]"

const statusLabel = TASK_STATUS_LABEL

/** Phase-colored card faces (rev 16): same very-low-alpha hues as the column
 *  tints, a bit stronger so a card reads its phase at a glance — left accent
 *  bar + faint background, priority flag dropped (it duplicated the signal).
 *  The bar + progress derive from the column the card lives in. */
const cardPhase: Record<TaskStatus, string> = {
  "not-started":
    "border-l-2 border-l-border bg-muted/[0.3] dark:bg-muted/[0.12]",
  ready:
    "border-l-2 border-l-violet-400/70 bg-violet-500/[0.09] dark:bg-violet-400/[0.13]",
  "in-progress":
    "border-l-2 border-l-sky-400/70 bg-sky-500/[0.09] dark:bg-sky-400/[0.13]",
  "to-review":
    "border-l-2 border-l-amber-400/70 bg-amber-500/[0.09] dark:bg-amber-400/[0.13]",
  done: "border-l-2 border-l-emerald-400/70 bg-emerald-500/[0.09] dark:bg-emerald-400/[0.13]",
}

const progressPhase: Record<TaskStatus, string> = {
  "not-started": "bg-muted-foreground/50",
  ready: "bg-violet-400",
  "in-progress": "bg-sky-400",
  "to-review": "bg-amber-400",
  done: "bg-emerald-400",
}

/** Empty-column face (rev 16): phase icon + short line, centered in the
 *  column, no bordered box, very subtle phase hue. */
const emptyPhase: Record<
  TaskStatus,
  { icon: typeof Stack; label: string; hint: string }
> = {
  "not-started": {
    icon: Stack,
    label: "Nothing queued",
    hint: "Tasks you haven't picked up yet land here.",
  },
  ready: {
    icon: HourglassLow,
    label: "Nothing ready",
    hint: "Tasks lined up for later appear here.",
  },
  "in-progress": {
    icon: Play,
    label: "Nothing in progress",
    hint: "Drag a card here to start work.",
  },
  "to-review": {
    icon: MagnifyingGlass,
    label: "Nothing to review",
    hint: "Finished work waiting for a look lands here.",
  },
  done: {
    icon: Check,
    label: "Nothing done yet",
    hint: "Completed tasks will collect here.",
  },
}

/** Subtle column tint per status (reference-style) — very low-alpha scoped
 *  hues, like the entity colors, never touching the theme tokens.
 *  Workflow: Not started (neutral) → Ready (violet) → In progress (sky) →
 *  To review (amber) → Done (emerald). */
const columnTint: Record<TaskStatus, string> = {
  "not-started": "border-border/60 bg-muted/[0.35] dark:bg-muted/[0.12]",
  ready: "border-violet-500/15 bg-violet-500/[0.035] dark:bg-violet-400/[0.05]",
  "in-progress": "border-sky-500/15 bg-sky-500/[0.035] dark:bg-sky-400/[0.05]",
  "to-review":
    "border-amber-500/15 bg-amber-500/[0.035] dark:bg-amber-400/[0.05]",
  done: "border-emerald-500/15 bg-emerald-500/[0.035] dark:bg-emerald-400/[0.05]",
}

let taskCounter = initialTasks.length
let subtaskCounter = 0
let linkCounter = 0

function nextSubtaskId() {
  return `st${Date.now()}-${++subtaskCounter}`
}

function nextLinkId() {
  return `lk${Date.now()}-${++linkCounter}`
}

function fmtDateTime(ts: number | undefined): string {
  if (!ts) return "—"
  const d = new Date(ts)
  const months = [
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
  const time = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  })
  return `${d.getDate()} ${months[d.getMonth()]}, ${d.getFullYear()} · ${time}`
}

function fmtActivityTime(ts: number): string {
  return new Date(ts).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

/** Fills defaults for tasks stored before the drawer fields existed. */
function normalizeTask(t: Task): Task {
  const createdAt = t.createdAt ?? Date.now()
  return migrateDueTime({
    ...t,
    status: migrateStatus(t.status),
    due: migrateDue(t.due),
    createdAt,
    updatedAt: t.updatedAt ?? createdAt,
    subtasks: t.subtasks ?? [],
    links: t.links ?? [],
    activity: t.activity ?? [],
  })
}

export function TasksWorkspace() {
  const [tasks, setTasks] = React.useState<Task[]>(() => {
    const stored = readJson<Task[] | null>(TASKS_STORAGE_KEY, null)
    return (stored ?? initialTasks).map(normalizeTask)
  })

  React.useEffect(() => {
    writeJson(TASKS_STORAGE_KEY, tasks)
  }, [tasks])

  const [query, setQuery] = React.useState("")
  // Pointer-based drag (rev 19) — replaced HTML5 DnD, which kept failing:
  // invisible default drag image, no drop targets for off-screen columns
  // (board is horizontally scrollable, browser never auto-scrolls it during
  // an HTML5 drag), and column auto-scroll reading as "everything moved".
  // Pointer Events give us: a visible clone glued to the cursor, deliberate
  // edge auto-scroll measured against viewport-fixed board edges (not the
  // scrolled element's own rect), and column hit-testing that works for
  // off-screen columns too once scrolled into view.
  const [draggedId, setDraggedId] = React.useState<string | null>(null)
  const [dragOverStatus, setDragOverStatus] = React.useState<TaskStatus | null>(
    null
  )
  // Live clone position (fixed positioning, pointer-events-none so it never
  // intercepts hit-testing). null = not dragging.
  const [dragPos, setDragPos] = React.useState<{
    x: number
    y: number
    w: number
    h: number
    dx: number
    dy: number
  } | null>(null)
  const boardRef = React.useRef<HTMLDivElement>(null)
  const cardRefs = React.useRef(new Map<string, HTMLElement>())
  const dragStateRef = React.useRef<{
    id: string
    startX: number
    startY: number
    grabDX: number
    grabDY: number
    active: boolean
    pointerId: number
  } | null>(null)
  const dragOverRef = React.useRef<TaskStatus | null>(null)
  // Set when a drag commits/cancels; the synthetic click right after pointerup
  // checks it and stands down, then it clears itself next tick.
  const suppressClickRef = React.useRef(false)
  const edgeScrollRef = React.useRef<number | null>(null)
  const lastPointerRef = React.useRef<{ x: number; y: number } | null>(null)
  const [sheetOpen, setSheetOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  // Create-mode draft (edit mode patches the task immediately).
  const [draftTitle, setDraftTitle] = React.useState("")
  const [draftStatus, setDraftStatus] =
    React.useState<TaskStatus>("not-started")
  const [subtaskDraft, setSubtaskDraft] = React.useState("")
  const [linkLabel, setLinkLabel] = React.useState("")
  const [linkUrl, setLinkUrl] = React.useState("")

  const editing = editingId ? tasks.find((t) => t.id === editingId) : undefined

  function patchTask(id: string, patch: Partial<Task>, activity?: string) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? touchTask(t, patch, activity) : t))
    )
  }

  function openCreate(presetStatus?: TaskStatus) {
    setEditingId(null)
    setDraftTitle("")
    setSubtaskDraft("")
    setLinkLabel("")
    setLinkUrl("")
    // Per-column "+ Add task" presets the new task's column (rev 17).
    setDraftStatus(presetStatus ?? "not-started")
    setSheetOpen(true)
  }

  function openEdit(task: Task) {
    setEditingId(task.id)
    setSubtaskDraft("")
    setLinkLabel("")
    setLinkUrl("")
    setSheetOpen(true)
  }

  function createTask() {
    const title = draftTitle.trim()
    if (!title) return
    const now = Date.now()
    const task: Task = {
      id: `t${++taskCounter}`,
      title,
      // No default project — empty renders as nothing on cards (rev 11).
      project: "",
      due: "",
      priority: "medium",
      status: draftStatus,
      subtasks: [],
      links: [],
      createdAt: now,
      updatedAt: now,
      activity: [{ id: `a${now}-create`, text: "Created this task", at: now }],
    }
    setTasks((prev) => [task, ...prev])
    setEditingId(task.id)
    setDraftTitle("")
    setSheetOpen(true)
  }

  function deleteTask(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id))
    setSheetOpen(false)
  }

  /** One-click create (rev 18): make a "New task" in this column and open
   *  its drawer ready to rename — no intermediate form. */
  function quickCreate(status: TaskStatus) {
    // eslint-disable-next-line react-hooks/purity -- runs on click, not render (same as createTask)
    const now = Date.now()
    const task: Task = {
      id: `t${++taskCounter}`,
      title: "New task",
      project: "",
      due: "",
      priority: "medium",
      status,
      subtasks: [],
      links: [],
      createdAt: now,
      updatedAt: now,
      activity: [{ id: `a${now}-create`, text: "Created this task", at: now }],
    }
    setTasks((prev) => [task, ...prev])
    setEditingId(task.id)
    setSubtaskDraft("")
    setLinkLabel("")
    setLinkUrl("")
    setSheetOpen(true)
  }

  /** Pointer drag lifecycle (rev 19). One window pointermove/up listener
   *  pair per drag; hit-test = board-relative column lookup, so off-screen
   *  columns work too. Edge auto-scroll: 56px zone inside the (viewport-
   *  fixed) board rect, pointer must be moving that way — the rev 8/16
   *  failure was re-measuring against the scrolled element's own rect. */
  function stopEdgeScroll() {
    if (edgeScrollRef.current !== null) {
      window.clearInterval(edgeScrollRef.current)
      edgeScrollRef.current = null
    }
  }

  function columnAtPoint(clientX: number, clientY: number) {
    const board = boardRef.current
    if (!board) return null
    const rect = board.getBoundingClientRect()
    if (clientX < rect.left || clientX > rect.right) return null
    if (clientY < rect.top || clientY > rect.bottom) return null
    const sections = board.querySelectorAll<HTMLElement>("section[data-status]")
    for (const sec of sections) {
      const r = sec.getBoundingClientRect()
      if (clientX >= r.left && clientX <= r.right) {
        return sec.dataset.status as TaskStatus
      }
    }
    return null
  }

  function updateDragOver(clientX: number, clientY: number) {
    const hit = columnAtPoint(clientX, clientY)
    if (hit !== dragOverRef.current) {
      dragOverRef.current = hit
      setDragOverStatus(hit)
    }
    // Edge auto-scroll toward whichever board edge the pointer is near.
    const board = boardRef.current
    if (!board) return
    const rect = board.getBoundingClientRect()
    const EDGE = 56
    const canLeft = board.scrollLeft > 0
    const canRight = board.scrollLeft < board.scrollWidth - board.clientWidth
    let step = 0
    if (clientX < rect.left + EDGE && canLeft) {
      step = -Math.max(
        3,
        Math.round(((rect.left + EDGE - clientX) / EDGE) * 12)
      )
    } else if (clientX > rect.right - EDGE && canRight) {
      step = Math.max(
        3,
        Math.round(((clientX - (rect.right - EDGE)) / EDGE) * 12)
      )
    }
    if (step === 0) {
      stopEdgeScroll()
      return
    }
    if (edgeScrollRef.current !== null) return // loop already running
    edgeScrollRef.current = window.setInterval(() => {
      const b = boardRef.current
      const p = lastPointerRef.current
      if (!b || !p) {
        stopEdgeScroll()
        return
      }
      const before = b.scrollLeft
      b.scrollLeft += step
      if (b.scrollLeft === before) {
        stopEdgeScroll()
        return
      }
      // Re-hit-test: scrolling may have brought a new column under the pointer.
      updateDragOver(p.x, p.y)
    }, 16)
  }

  function endDrag(commit: boolean) {
    stopEdgeScroll()
    const st = dragStateRef.current
    dragStateRef.current = null
    if (st?.active) {
      suppressClickRef.current = true
      window.setTimeout(() => {
        suppressClickRef.current = false
      }, 50)
    }
    lastPointerRef.current = null
    setDraggedId(null)
    setDragPos(null)
    const target = dragOverRef.current
    dragOverRef.current = null
    setDragOverStatus(null)
    if (!commit || !st || !st.active || !target) return
    const task = tasks.find((t) => t.id === st.id)
    if (!task || task.status === target) return
    patchTask(task.id, { status: target }, `Moved to ${statusLabel[target]}`)
  }

  function onCardPointerDown(taskId: string, e: React.PointerEvent) {
    // Primary button / touch only; ignore right-click and modifier chords.
    if (e.button !== 0 && e.pointerType === "mouse") return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const el = cardRefs.current.get(taskId)
    if (!el) return
    const rect = el.getBoundingClientRect()
    dragStateRef.current = {
      id: taskId,
      startX: e.clientX,
      startY: e.clientY,
      grabDX: e.clientX - rect.left,
      grabDY: e.clientY - rect.top,
      active: false,
      pointerId: e.pointerId,
    }

    function onMove(ev: PointerEvent) {
      const st = dragStateRef.current
      if (!st || ev.pointerId !== st.pointerId) return
      lastPointerRef.current = { x: ev.clientX, y: ev.clientY }
      if (!st.active) {
        // 6px threshold: below it the press stays a click (opens drawer).
        if (Math.hypot(ev.clientX - st.startX, ev.clientY - st.startY) < 6)
          return
        st.active = true
        setDraggedId(st.id)
        document.body.style.cursor = "grabbing"
        document.body.style.userSelect = "none"
      }
      setDragPos({
        x: ev.clientX,
        y: ev.clientY,
        w: rect.width,
        h: rect.height,
        dx: st.grabDX,
        dy: st.grabDY,
      })
      updateDragOver(ev.clientX, ev.clientY)
    }

    function onUp(ev: PointerEvent) {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
      document.body.style.cursor = ""
      document.body.style.userSelect = ""
      if (ev.pointerId !== dragStateRef.current?.pointerId) return
      endDrag(true)
    }

    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onUp)
  }

  const q = query.trim().toLowerCase()
  const visible = sortTasks(
    q
      ? tasks.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.project.toLowerCase().includes(q)
        )
      : tasks
  )
  const doneCount = tasks.filter((t) => t.status === "done").length
  const overdueCount = tasks.filter((t) => dueBucket(t) === "overdue").length
  const highPriority = sortTasks(
    tasks.filter((t) => t.priority === "high" && t.status !== "done")
  )

  const columns = TASK_STATUSES

  function addSubtask() {
    if (!editing) return
    const title = subtaskDraft.trim()
    if (!title) return
    patchTask(
      editing.id,
      {
        subtasks: [
          ...(editing.subtasks ?? []),
          { id: nextSubtaskId(), title, done: false },
        ],
      },
      `Added subtask "${title}"`
    )
    setSubtaskDraft("")
  }

  function toggleSubtask(subId: string) {
    if (!editing) return
    const subs = (editing.subtasks ?? []).map((s) =>
      s.id === subId ? { ...s, done: !s.done } : s
    )
    const sub = (editing.subtasks ?? []).find((s) => s.id === subId)
    patchTask(
      editing.id,
      { subtasks: subs },
      sub
        ? `${sub.done ? "Uncompleted" : "Completed"} "${sub.title}"`
        : undefined
    )
  }

  function deleteSubtask(subId: string) {
    if (!editing) return
    patchTask(
      editing.id,
      { subtasks: (editing.subtasks ?? []).filter((s) => s.id !== subId) },
      "Removed a subtask"
    )
  }

  function addLink() {
    if (!editing) return
    const url = linkUrl.trim()
    if (!url) return
    const label = linkLabel.trim() || url
    patchTask(
      editing.id,
      {
        links: [...(editing.links ?? []), { id: nextLinkId(), label, url }],
      },
      `Added link "${label}"`
    )
    setLinkLabel("")
    setLinkUrl("")
  }

  function deleteLink(linkId: string) {
    if (!editing) return
    patchTask(
      editing.id,
      { links: (editing.links ?? []).filter((l) => l.id !== linkId) },
      "Removed a link"
    )
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Tasks
          </h1>
          <p className="text-sm text-muted-foreground">
            {doneCount} of {tasks.length} done
            {overdueCount > 0 && (
              <span className="text-destructive">
                {" "}
                · {overdueCount} overdue
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <MagnifyingGlass
              weight="regular"
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks…"
              aria-label="Search tasks"
              className="w-44 pl-8 shadow-[inset_0_1px_2px_0_rgb(0_0_0/0.04)]"
            />
          </div>
          <Button onClick={() => openCreate()} className="shrink-0">
            <Plus weight="regular" />
            New task
          </Button>
        </div>
      </div>

      {highPriority.length > 0 && (
        <section aria-label="High priority">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-medium">
            <Flag weight="fill" className="size-4 text-destructive" />
            High priority
            <Badge variant="secondary">{highPriority.length}</Badge>
          </h2>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {highPriority.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => openEdit(task)}
                className={cn(
                  tactileCard,
                  tactileCardHover,
                  "flex w-56 shrink-0 flex-col gap-1 rounded-xl border border-destructive/30 bg-card px-3 py-2 text-left transition-shadow"
                )}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="truncate text-sm font-medium">
                    {task.title}
                  </span>
                  <ArrowRight
                    weight="regular"
                    className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                  />
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {task.project} · {statusLabel[task.status]} ·{" "}
                  {formatDue(task)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div
        ref={boardRef}
        className="flex min-h-0 w-full min-w-0 flex-1 gap-4 overflow-x-auto pb-1"
      >
        {columns.map((status) => {
          const colTasks = visible.filter((t) => t.status === status)
          return (
            <section
              key={status}
              data-status={status}
              aria-label={statusLabel[status]}
              className={cn(
                "flex min-h-0 w-72 shrink-0 flex-col rounded-2xl border p-3 transition-shadow",
                columnTint[status],
                trayColumn,
                dragOverStatus === status &&
                  "ring-2 ring-primary/40 ring-offset-2 ring-offset-background"
              )}
            >
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-lg tracking-tight">
                  {statusLabel[status]}
                </h2>
                <Badge variant="secondary">{colTasks.length}</Badge>
              </div>
              <div
                className={cn(
                  "flex min-h-0 flex-1 flex-col gap-2 pr-0.5",
                  // During a drag, freeze the column's own scroll: the browser
                  // auto-scrolling the list mid-drag reads as "every card got
                  // dragged". Re-enabled on drag end (draggedId clears).
                  draggedId ? "overflow-hidden" : "overflow-y-auto"
                )}
              >
                {colTasks.length === 0
                  ? (() => {
                      const EmptyIcon = emptyPhase[status].icon
                      return (
                        <div
                          className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-3 py-8 text-center"
                          aria-label={
                            dragOverStatus === status
                              ? "Drop to move here"
                              : `${statusLabel[status]} is empty`
                          }
                        >
                          <EmptyIcon
                            weight="regular"
                            className="size-8 text-muted-foreground/50"
                          />
                          <p className="text-xs font-medium text-muted-foreground">
                            {dragOverStatus === status
                              ? "Drop to move here"
                              : emptyPhase[status].label}
                          </p>
                          {dragOverStatus !== status && (
                            <p className="max-w-44 text-[11px] leading-snug text-muted-foreground/70">
                              {emptyPhase[status].hint}
                            </p>
                          )}
                        </div>
                      )
                    })()
                  : colTasks.map((task) => {
                      const bucket = dueBucket(task)
                      const subs = task.subtasks ?? []
                      const doneSubs = subs.filter((s) => s.done).length
                      return (
                        <Card
                          key={task.id}
                          size="sm"
                          ref={(el) => {
                            if (el) cardRefs.current.set(task.id, el)
                            else cardRefs.current.delete(task.id)
                          }}
                          onPointerDown={(e) => onCardPointerDown(task.id, e)}
                          className={cn(
                            tactileCard,
                            tactileCardHover,
                            "cursor-grab touch-none transition-shadow active:cursor-grabbing",
                            cardPhase[task.status],
                            task.status === "done" && "opacity-60",
                            draggedId === task.id &&
                              "opacity-40 shadow-[0_8px_20px_0_rgb(0_0_0/0.14)] dark:shadow-[0_8px_20px_0_rgb(0_0_0/0.5)]"
                          )}
                          onClick={() => {
                            // Drag just ended on this card — the click that
                            // follows pointerup must not open the drawer.
                            // (dragStateRef is already cleared; draggedId was
                            // just reset too, so gate on a post-drag timestamp
                            // via suppressClickRef set in a microtask below.)
                            if (suppressClickRef.current) return
                            openEdit(task)
                          }}
                        >
                          <CardContent className="flex flex-col gap-2.5 p-4">
                            {/* Phase-colored face (rev 16): title first, full-width
                              (no flag), quiet meta second. Phase hue reads via
                              the left bar + tint; expressiveness stays subtle. */}
                            <div className="flex items-start">
                              <p
                                className={cn(
                                  "line-clamp-2 min-w-0 flex-1 text-sm leading-snug font-medium",
                                  task.status === "done" && "line-through"
                                )}
                              >
                                {task.title}
                              </p>
                            </div>
                            {subs.length > 0 && (
                              <div
                                className="h-1.5 overflow-hidden rounded-full bg-muted"
                                role="progressbar"
                                aria-valuenow={Math.round(
                                  subtaskProgress(task) * 100
                                )}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label={`${doneSubs} of ${subs.length} subtasks done`}
                              >
                                <div
                                  className={cn(
                                    "h-full rounded-full transition-all",
                                    progressPhase[task.status]
                                  )}
                                  style={{
                                    width: `${subtaskProgress(task) * 100}%`,
                                  }}
                                />
                              </div>
                            )}
                            <div className="flex min-w-0 items-center gap-2.5 text-xs text-muted-foreground">
                              {task.project && (
                                <span className="max-w-28 truncate rounded-full border border-border/60 bg-muted/40 px-1.5 py-px">
                                  {task.project}
                                </span>
                              )}
                              <span
                                className={cn(
                                  "flex shrink-0 items-center gap-1",
                                  bucket === "overdue" &&
                                    "font-medium text-destructive"
                                )}
                              >
                                {task.dueTime ? (
                                  <Clock
                                    weight="regular"
                                    className="size-3.5"
                                  />
                                ) : (
                                  <CalendarBlank
                                    weight="regular"
                                    className="size-3.5"
                                  />
                                )}
                                {formatDue(task)}
                              </span>
                              {subs.length > 0 && (
                                <span className="flex shrink-0 items-center gap-1 tabular-nums">
                                  <ListChecks
                                    weight="regular"
                                    className="size-3.5"
                                  />
                                  {doneSubs}/{subs.length}
                                </span>
                              )}
                              {task.notes && (
                                <NoteBlank
                                  weight="regular"
                                  className="size-3.5 shrink-0"
                                  aria-label="Has notes"
                                />
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
              </div>
              {/* Fixed footer (rev 17), centered (rev 18): sits outside the
                  scrolling list so it's always visible at the column's
                  bottom edge — one click creates a "New task" in this
                  column and opens its drawer (quickCreate). */}
              <Button
                variant="ghost"
                onClick={() => quickCreate(status)}
                className="mt-2 w-full shrink-0 justify-center text-muted-foreground hover:text-foreground"
                aria-label={`Add task to ${statusLabel[status]}`}
              >
                <Plus weight="regular" />
                Add task
              </Button>
            </section>
          )
        })}
      </div>

      {/* Drag clone (rev 19): fixed-position mini face glued to the cursor,
          pointer-events-none so hit-testing always sees the board. */}
      {dragPos &&
        draggedId &&
        (() => {
          const task = tasks.find((t) => t.id === draggedId)
          if (!task) return null
          const subs = task.subtasks ?? []
          const doneSubs = subs.filter((s) => s.done).length
          return (
            <div
              aria-hidden="true"
              className={cn(
                tactileCard,
                "pointer-events-none fixed z-50 rounded-xl border bg-card shadow-[0_16px_40px_-12px_rgb(0_0_0/0.35)] dark:shadow-[0_16px_40px_-12px_rgb(0_0_0/0.7)]",
                cardPhase[task.status]
              )}
              style={{
                left: dragPos.x - dragPos.dx,
                top: dragPos.y - dragPos.dy,
                width: dragPos.w,
              }}
            >
              <div className="flex flex-col gap-2.5 p-4">
                <p
                  className={cn(
                    "line-clamp-2 text-sm leading-snug font-medium",
                    task.status === "done" && "line-through"
                  )}
                >
                  {task.title}
                </p>
                {subs.length > 0 && (
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        progressPhase[task.status]
                      )}
                      style={{ width: `${subtaskProgress(task) * 100}%` }}
                    />
                  </div>
                )}
                <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
                  {task.project && (
                    <span className="max-w-28 truncate rounded-full border border-border/60 bg-muted/40 px-1.5 py-px">
                      {task.project}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    {task.dueTime ? (
                      <Clock weight="regular" className="size-3.5" />
                    ) : (
                      <CalendarBlank weight="regular" className="size-3.5" />
                    )}
                    {formatDue(task)}
                  </span>
                  {subs.length > 0 && (
                    <span className="flex items-center gap-1 tabular-nums">
                      <ListChecks weight="regular" className="size-3.5" />
                      {doneSubs}/{subs.length}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )
        })()}

      {/* Detail / create drawer — edits save immediately via touchTask. */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{editing ? editing.title : "New task"}</SheetTitle>
            <SheetDescription>
              {editing
                ? "Changes save as you type."
                : "Give it a title, then fill in the details."}
            </SheetDescription>
          </SheetHeader>

          {editing ? (
            <div className="flex flex-col gap-5 px-4 pb-4">
              {/* Title */}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="task-title">Title</Label>
                <Input
                  id="task-title"
                  value={editing.title}
                  onChange={(e) =>
                    patchTask(editing.id, { title: e.target.value })
                  }
                  autoFocus
                />
              </div>

              {/* Metadata rows */}
              <dl className="flex flex-col gap-3 text-sm">
                <div className="flex items-center gap-3">
                  <dt className="flex w-28 shrink-0 items-center gap-2 text-muted-foreground">
                    <Flag weight="regular" className="size-4" /> Priority
                  </dt>
                  <dd className="flex-1">
                    <Select
                      value={editing.priority}
                      onValueChange={(v) =>
                        v &&
                        patchTask(
                          editing.id,
                          { priority: v as TaskPriority },
                          `Set priority to ${v}`
                        )
                      }
                    >
                      <SelectTrigger aria-label="Priority" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                  </dd>
                </div>

                <div className="flex items-center gap-3">
                  <dt className="flex w-28 shrink-0 items-center gap-2 text-muted-foreground">
                    <Circle weight="regular" className="size-4" /> Status
                  </dt>
                  <dd className="flex-1">
                    <Select
                      value={editing.status}
                      onValueChange={(v) =>
                        v &&
                        patchTask(
                          editing.id,
                          { status: v as TaskStatus },
                          `Moved to ${statusLabel[v as TaskStatus]}`
                        )
                      }
                    >
                      <SelectTrigger aria-label="Status" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="not-started">Not started</SelectItem>
                        <SelectItem value="ready">Ready</SelectItem>
                        <SelectItem value="in-progress">In progress</SelectItem>
                        <SelectItem value="to-review">To review</SelectItem>
                        <SelectItem value="done">Done</SelectItem>
                      </SelectContent>
                    </Select>
                  </dd>
                </div>

                <div className="flex items-center gap-3">
                  <dt className="flex w-28 shrink-0 items-center gap-2 text-muted-foreground">
                    <FolderOpen weight="regular" className="size-4" /> Project
                  </dt>
                  <dd className="flex-1">
                    <Input
                      value={editing.project}
                      onChange={(e) =>
                        patchTask(editing.id, { project: e.target.value })
                      }
                      aria-label="Project"
                      placeholder="No project"
                    />
                  </dd>
                </div>

                <div className="flex items-start gap-3">
                  <dt className="flex w-28 shrink-0 items-center gap-2 pt-2 text-muted-foreground">
                    <CalendarBlank weight="regular" className="size-4" /> Due
                  </dt>
                  <dd className="grid flex-1 grid-cols-2 gap-2">
                    <Popover>
                      <PopoverTrigger
                        render={
                          <Button
                            variant="outline"
                            className="h-8 w-full justify-start font-normal"
                            aria-label={
                              editing.due
                                ? `Due date: ${formatDue(editing)}. Change date`
                                : "Set due date"
                            }
                          >
                            <CalendarBlank
                              weight="regular"
                              className="size-4 text-muted-foreground"
                            />
                            <span className="truncate">
                              {editing.due ? formatDue(editing) : "Pick a date"}
                            </span>
                          </Button>
                        }
                      />
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={
                            editing.due
                              ? new Date(`${editing.due}T12:00:00`)
                              : undefined
                          }
                          onSelect={(date) => {
                            const iso = date
                              ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
                              : ""
                            patchTask(
                              editing.id,
                              { due: iso },
                              iso
                                ? `Set due date to ${iso}`
                                : "Cleared due date"
                            )
                          }}
                          autoFocus
                        />
                        {editing.due && (
                          <div className="border-t border-border p-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="w-full text-muted-foreground"
                              onClick={() =>
                                patchTask(
                                  editing.id,
                                  { due: "", dueTime: undefined },
                                  "Cleared due date"
                                )
                              }
                            >
                              Clear date
                            </Button>
                          </div>
                        )}
                      </PopoverContent>
                    </Popover>
                    <Popover>
                      <PopoverTrigger
                        render={
                          <Button
                            variant="outline"
                            disabled={!editing.due}
                            className={cn(
                              "h-8 w-full justify-start font-normal",
                              !editing.due && "opacity-50"
                            )}
                            aria-label={
                              editing.dueTime
                                ? `Due time: ${editing.dueTime}. Change time`
                                : "Set due time"
                            }
                          >
                            <Clock
                              weight="regular"
                              className="size-4 text-muted-foreground"
                            />
                            <span className="truncate">
                              {editing.dueTime ?? "Pick a time"}
                            </span>
                          </Button>
                        }
                      />
                      <PopoverContent className="w-auto p-0" align="start">
                        <div className="flex">
                          <div
                            className="flex max-h-56 w-16 flex-col gap-0.5 overflow-y-auto p-1.5"
                            role="listbox"
                            aria-label="Hour"
                          >
                            {Array.from({ length: 24 }, (_, h) => {
                              const hh = String(h).padStart(2, "0")
                              const active = editing.dueTime?.slice(0, 2) === hh
                              return (
                                <Button
                                  key={hh}
                                  variant={active ? "default" : "ghost"}
                                  size="sm"
                                  className="h-7 shrink-0 tabular-nums"
                                  onClick={() =>
                                    patchTask(
                                      editing.id,
                                      {
                                        dueTime: `${hh}:${editing.dueTime?.slice(3, 5) ?? "00"}`,
                                      },
                                      `Set due time to ${hh}:${editing.dueTime?.slice(3, 5) ?? "00"}`
                                    )
                                  }
                                >
                                  {hh}
                                </Button>
                              )
                            })}
                          </div>
                          <div
                            className="flex max-h-56 w-16 flex-col gap-0.5 overflow-y-auto border-l border-border p-1.5"
                            role="listbox"
                            aria-label="Minute"
                          >
                            {Array.from({ length: 60 }, (_, m) => {
                              const mm = String(m).padStart(2, "0")
                              const active = editing.dueTime?.slice(3, 5) === mm
                              return (
                                <Button
                                  key={mm}
                                  variant={active ? "default" : "ghost"}
                                  size="sm"
                                  className="h-7 shrink-0 tabular-nums"
                                  onClick={() =>
                                    patchTask(
                                      editing.id,
                                      {
                                        dueTime: `${editing.dueTime?.slice(0, 2) ?? "12"}:${mm}`,
                                      },
                                      `Set due time to ${editing.dueTime?.slice(0, 2) ?? "12"}:${mm}`
                                    )
                                  }
                                >
                                  {mm}
                                </Button>
                              )
                            })}
                          </div>
                        </div>
                        {editing.dueTime && (
                          <div className="border-t border-border p-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="w-full text-muted-foreground"
                              onClick={() =>
                                patchTask(
                                  editing.id,
                                  { dueTime: undefined },
                                  "Cleared due time"
                                )
                              }
                            >
                              Clear time
                            </Button>
                          </div>
                        )}
                      </PopoverContent>
                    </Popover>
                  </dd>
                </div>

                <div className="flex items-center gap-3 text-muted-foreground">
                  <dt className="flex w-28 shrink-0 items-center gap-2">
                    <Clock weight="regular" className="size-4" /> Created
                  </dt>
                  <dd className="text-foreground">
                    {fmtDateTime(editing.createdAt)}
                  </dd>
                </div>

                <div className="flex items-center gap-3 text-muted-foreground">
                  <dt className="flex w-28 shrink-0 items-center gap-2">
                    <ClockCounterClockwise
                      weight="regular"
                      className="size-4"
                    />{" "}
                    Updated
                  </dt>
                  <dd className="text-foreground">
                    {fmtDateTime(editing.updatedAt)}
                  </dd>
                </div>
              </dl>

              {/* Notes */}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="task-notes" className="flex items-center gap-2">
                  <NoteBlank weight="regular" className="size-4" /> Notes
                </Label>
                <Textarea
                  id="task-notes"
                  value={editing.notes ?? ""}
                  onChange={(e) =>
                    patchTask(editing.id, { notes: e.target.value })
                  }
                  placeholder="Brief, context, links to know…"
                  rows={3}
                  className="resize-none shadow-[inset_0_1px_2px_0_rgb(0_0_0/0.04)]"
                />
              </div>

              {/* Subtasks */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2">
                    <ListChecks weight="regular" className="size-4" />
                    Subtasks
                  </Label>
                  {(editing.subtasks?.length ?? 0) > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {editing.subtasks?.filter((s) => s.done).length}/
                      {editing.subtasks?.length} done ·{" "}
                      {Math.round(subtaskProgress(editing) * 100)}%
                    </span>
                  )}
                </div>
                {(editing.subtasks?.length ?? 0) > 0 && (
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuenow={Math.round(subtaskProgress(editing) * 100)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Subtask progress"
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${subtaskProgress(editing) * 100}%` }}
                    />
                  </div>
                )}
                <ul className="flex flex-col gap-0.5">
                  {(editing.subtasks ?? []).map((sub) => (
                    <li
                      key={sub.id}
                      className="group flex items-center gap-2 rounded-md px-1 py-1 hover:bg-muted/60"
                    >
                      <Checkbox
                        checked={sub.done}
                        onCheckedChange={() => toggleSubtask(sub.id)}
                        aria-label={`Mark subtask ${sub.title} ${sub.done ? "not done" : "done"}`}
                      />
                      <span
                        className={cn(
                          "min-w-0 flex-1 truncate text-sm",
                          sub.done && "text-muted-foreground line-through"
                        )}
                      >
                        {sub.title}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => deleteSubtask(sub.id)}
                        aria-label={`Delete subtask ${sub.title}`}
                        className="shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive"
                      >
                        <X weight="regular" />
                      </Button>
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2">
                  <Input
                    value={subtaskDraft}
                    onChange={(e) => setSubtaskDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        addSubtask()
                      }
                    }}
                    placeholder="Add a subtask…"
                    aria-label="New subtask title"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={addSubtask}
                    disabled={!subtaskDraft.trim()}
                    aria-label="Add subtask"
                    className="shrink-0"
                  >
                    <Plus weight="regular" />
                  </Button>
                </div>
              </div>

              {/* Links */}
              <div className="flex flex-col gap-2">
                <Label className="flex items-center gap-2">
                  <LinkSimple weight="regular" className="size-4" /> Links
                </Label>
                <ul className="flex flex-col gap-1">
                  {(editing.links ?? []).map((link) => (
                    <li
                      key={link.id}
                      className="group flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5"
                    >
                      <LinkSimple
                        weight="regular"
                        className="size-4 shrink-0 text-muted-foreground"
                      />
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="min-w-0 flex-1 truncate text-sm underline-offset-2 hover:underline"
                      >
                        {link.label}
                      </a>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => deleteLink(link.id)}
                        aria-label={`Remove link ${link.label}`}
                        className="shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive"
                      >
                        <X weight="regular" />
                      </Button>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-col gap-2">
                  <Input
                    value={linkLabel}
                    onChange={(e) => setLinkLabel(e.target.value)}
                    placeholder="Label (e.g. Design brief)"
                    aria-label="Link label"
                  />
                  <div className="flex gap-2">
                    <Input
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          addLink()
                        }
                      }}
                      placeholder="https://…"
                      aria-label="Link URL"
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={addLink}
                      disabled={!linkUrl.trim()}
                      aria-label="Add link"
                      className="shrink-0"
                    >
                      <Plus weight="regular" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Activity */}
              {(editing.activity?.length ?? 0) > 0 && (
                <div className="flex flex-col gap-2">
                  <Label className="flex items-center gap-2">
                    <ClockCounterClockwise
                      weight="regular"
                      className="size-4"
                    />{" "}
                    Activity
                  </Label>
                  <ul className="flex flex-col gap-1.5">
                    {editing.activity?.map((a) => (
                      <li
                        key={a.id}
                        className="flex items-baseline gap-2 text-sm"
                      >
                        <span className="min-w-0 flex-1 truncate">
                          {a.text}
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {fmtActivityTime(a.at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <SheetFooter className="p-0">
                {/* Delete needs confirmation (rev 18): it's instant and
                    irreversible, the button sits at the drawer footer where
                    a slip is easy. Cancel keeps the task; Delete removes. */}
                <AlertDialog>
                  <AlertDialogTrigger
                    render={
                      <Button
                        variant="ghost"
                        className="w-full text-destructive hover:text-destructive"
                      />
                    }
                  >
                    <Trash weight="regular" />
                    Delete task
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this task?</AlertDialogTitle>
                      <AlertDialogDescription>
                        “{editing.title}” will be permanently removed. This
                        can&apos;t be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        variant="destructive"
                        onClick={() => deleteTask(editing.id)}
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </SheetFooter>
            </div>
          ) : (
            <div className="flex flex-col gap-4 px-4 pb-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-task-title">Title</Label>
                <Input
                  id="new-task-title"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      createTask()
                    }
                  }}
                  placeholder="What needs doing?"
                  autoFocus
                />
              </div>
              <p className="text-xs text-muted-foreground">
                After creating, you can set the deadline, notes, subtasks, and
                links right here.
              </p>
              <SheetFooter className="p-0">
                <div className="flex items-center gap-2">
                  <Button
                    onClick={createTask}
                    disabled={!draftTitle.trim()}
                    className="flex-1"
                  >
                    Add task
                  </Button>
                  <Button variant="outline" onClick={() => setSheetOpen(false)}>
                    <X weight="regular" />
                    Cancel
                  </Button>
                </div>
              </SheetFooter>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
