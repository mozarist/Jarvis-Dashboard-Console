import {
  Bell,
  Brain,
  CalendarBlank,
  ChatCircleText,
  CheckCircle,
  Clock,
  Code,
  Folder,
  Gear,
  GitBranch,
  GithubLogo,
  GoogleLogo,
  ListChecks,
  Microphone,
  Rocket,
  Robot,
  SpotifyLogo,
  Sun,
  Target,
  Users,
  type Icon,
} from "@phosphor-icons/react"

/* ---------------- Tasks ---------------- */

export type TaskStatus =
  "not-started" | "ready" | "in-progress" | "to-review" | "done"

/** Workflow order left → right (board columns + status cycling). */
export const TASK_STATUSES: TaskStatus[] = [
  "not-started",
  "ready",
  "in-progress",
  "to-review",
  "done",
]

/** Human label per status. */
export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  "not-started": "Not started",
  ready: "Ready",
  "in-progress": "In progress",
  "to-review": "To review",
  done: "Done",
}

/** Migrates legacy 3-status values: todo → not-started (rev 6). */
export function migrateStatus(status: string): TaskStatus {
  if (status === "todo") return "not-started"
  if (
    status === "not-started" ||
    status === "ready" ||
    status === "in-progress" ||
    status === "to-review" ||
    status === "done"
  ) {
    return status
  }
  return "not-started"
}
export type TaskPriority = "low" | "medium" | "high"

export type Subtask = { id: string; title: string; done: boolean }

export type TaskLink = { id: string; label: string; url: string }

export type TaskActivity = { id: string; text: string; at: number }

export type Task = {
  id: string
  title: string
  project: string
  /** ISO date `YYYY-MM-DD`, or "" for no due date (Module 25). */
  due: string
  /** Optional due time `HH:MM` — pairs with `due` for a fuller deadline. */
  dueTime?: string
  priority: TaskPriority
  status: TaskStatus
  /** Free-form brief/notes for the task (drawer detail, Module 25 rev2). */
  notes?: string
  /** Checklist items; progress is derived from done/total. */
  subtasks?: Subtask[]
  /** External references (label + URL) — the no-backend stand-in for uploads. */
  links?: TaskLink[]
  createdAt?: number
  updatedAt?: number
  activity?: TaskActivity[]
}

/** Subtask progress 0..1 (0 when there are no subtasks). */
export function subtaskProgress(task: Task): number {
  const subs = task.subtasks ?? []
  if (subs.length === 0) return 0
  return subs.filter((s) => s.done).length / subs.length
}

let activityCounter = 0

/** Single mutation point: applies a patch, stamps updatedAt, and appends an
 *  activity entry (capped). Every drawer/board edit goes through here so the
 *  timeline stays truthful. */
export function touchTask(
  task: Task,
  patch: Partial<Task>,
  activityText?: string
): Task {
  const now = Date.now()
  const next: Task = { ...task, ...patch, updatedAt: now }
  if (activityText) {
    next.activity = [
      { id: `a${now}-${++activityCounter}`, text: activityText, at: now },
      ...(task.activity ?? []),
    ].slice(0, 20)
  }
  return next
}

function isoOffset(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export const initialTasks: Task[] = [
  {
    id: "t1",
    title: "Review Q3 roadmap draft",
    project: "Planning",
    due: isoOffset(0),
    dueTime: "12:00",
    priority: "high",
    status: "in-progress",
    notes:
      "Draft is in the Planning doc. Focus the review on scope cuts and the Q4 handoff risks.",
    subtasks: [
      { id: "t1-s1", title: "Skim the draft end to end", done: true },
      { id: "t1-s2", title: "Mark scope-cut candidates", done: true },
      { id: "t1-s3", title: "Write review comments", done: false },
      { id: "t1-s4", title: "Send to Planning channel", done: false },
    ],
    links: [
      {
        id: "t1-l1",
        label: "Q3 roadmap draft",
        url: "https://drive.google.com",
      },
    ],
  },
  {
    id: "t2",
    title: "Fix sidebar cookie handling",
    project: "jarvis-dashboard",
    due: isoOffset(0),
    dueTime: "15:00",
    priority: "high",
    status: "ready",
    notes:
      "Cookie path breaks after login redirect. Repro: incognito, sign in, open sidebar.",
    subtasks: [
      { id: "t2-s1", title: "Reproduce in incognito", done: false },
      { id: "t2-s2", title: "Patch cookie path", done: false },
    ],
  },
  {
    id: "t3",
    title: "Prep design sync brief",
    project: "Design",
    due: isoOffset(0),
    dueTime: "14:00",
    priority: "medium",
    status: "in-progress",
  },
  {
    id: "t4",
    title: "Summarize yesterday's engineering session",
    project: "Memory",
    due: isoOffset(1),
    priority: "medium",
    status: "to-review",
  },
  {
    id: "t5",
    title: "Update focus block to 18:00",
    project: "Calendar",
    due: isoOffset(0),
    priority: "low",
    status: "done",
  },
  {
    id: "t6",
    title: "Book travel for design offsite",
    project: "Personal",
    due: isoOffset(4),
    priority: "low",
    status: "not-started",
  },
]

export type TaskFilter = "all" | TaskStatus | "high"

/* ---------------- Connected Apps ---------------- */

export type ConnectedApp = {
  name: string
  service: string
  description: string
  status: "connected" | "available"
  lastSync: string
  icon: Icon
}

export const connectedApps: ConnectedApp[] = [
  {
    name: "Google Calendar",
    service: "Schedule",
    description: "Meetings, focus blocks, and reminders feed your daily plan.",
    status: "connected",
    lastSync: "Synced 4m ago",
    icon: CalendarBlank,
  },
  {
    name: "Google Drive",
    service: "Files",
    description: "Documents and notes H.A.R.V.E.Y can reference in context.",
    status: "connected",
    lastSync: "Synced 18m ago",
    icon: GoogleLogo,
  },
  {
    name: "GitHub",
    service: "Code",
    description: "Commits and pull requests power the Engineering view.",
    status: "available",
    lastSync: "Not connected",
    icon: GithubLogo,
  },
  {
    name: "Spotify",
    service: "Music",
    description: "Focus playlists during deep-work sessions.",
    status: "available",
    lastSync: "Not connected",
    icon: SpotifyLogo,
  },
]

export const googleApps = connectedApps
  .filter((a) => a.name.startsWith("Google"))
  .map((a) => a.name)

/* ---------------- Engineering ---------------- */

export type Project = {
  name: string
  description: string
  branch: string
  status: "active" | "paused" | "review"
  icon: Icon
}

export const projects: Project[] = [
  {
    name: "jarvis-dashboard",
    description: "Personal AI workspace frontend (this app)",
    branch: "feat/assistant-workspace",
    status: "active",
    icon: Code,
  },
  {
    name: "openjarvis-core",
    description: "Local assistant runtime — future integration",
    branch: "main",
    status: "paused",
    icon: Folder,
  },
  {
    name: "dotfiles",
    description: "Shell, editor, and tooling configuration",
    branch: "main",
    status: "review",
    icon: GitBranch,
  },
]

export type EngActivity = {
  icon: Icon
  title: string
  detail: string
  when: string
}

export const engineeringActivity: EngActivity[] = [
  {
    icon: GitBranch,
    title: "Committed fix in jarvis-dashboard",
    detail: "feat/assistant-workspace · 3 files",
    when: "48m ago",
  },
  {
    icon: Rocket,
    title: "Deploy preview ready",
    detail: "Vercel preview · green checks",
    when: "2h ago",
  },
  {
    icon: Robot,
    title: "OpenCode session completed",
    detail: "Sidebar resize implementation",
    when: "Yesterday",
  },
  {
    icon: Users,
    title: "PR #42 review requested",
    detail: "dotfiles · awaiting your review",
    when: "Yesterday",
  },
]

export const engineeringCollaborator = {
  name: "OpenCode",
  role: "Engineering session",
  status: "working" as const,
  detail: "Pairing on jarvis-dashboard · feat/assistant-workspace",
}

/* ---------------- Memory ---------------- */

export type MemoryCategory =
  "Preference" | "Project" | "People" | "Decision" | "Reminder"

export type MemoryEntry = {
  id: string
  title: string
  body: string
  category: MemoryCategory
  saved: string
}

export const memoryEntries: MemoryEntry[] = [
  {
    id: "mem1",
    title: "Focus blocks after 18:00",
    body: "Prefers deep work in the evening; mornings are for meetings and planning.",
    category: "Preference",
    saved: "2d ago",
  },
  {
    id: "mem2",
    title: "Sidebar collapse decision",
    body: "Chose icon-collapse with drag-to-resize over offcanvas; width persists via cookie.",
    category: "Decision",
    saved: "Yesterday",
  },
  {
    id: "mem3",
    title: "Design sync attendees",
    body: "Maya (design lead), Tomas (eng), you. Notes land in Memory after each sync.",
    category: "People",
    saved: "3d ago",
  },
  {
    id: "mem4",
    title: "jarvis-dashboard stack",
    body: "Next 16 + Base UI + Tailwind v4. No backend yet; mock data only.",
    category: "Project",
    saved: "5d ago",
  },
  {
    id: "mem5",
    title: "Call mom Sunday",
    body: "Weekly check-in, Sunday afternoon.",
    category: "Reminder",
    saved: "1w ago",
  },
  {
    id: "mem6",
    title: "Brief tone: concise",
    body: "Prefers 30-second briefs; expand only when asked.",
    category: "Preference",
    saved: "1w ago",
  },
]

/* ---------------- Activity feed ---------------- */

export type FeedItem = {
  icon: Icon
  title: string
  detail: string
  when: string
  group: "Today" | "Yesterday" | "Earlier"
}

export const activityFeed: FeedItem[] = [
  {
    icon: CheckCircle,
    title: "Completed 'Review Q3 roadmap'",
    detail: "Tasks",
    when: "12m ago",
    group: "Today",
  },
  {
    icon: GitBranch,
    title: "Committed fix in jarvis-dashboard",
    detail: "Engineering",
    when: "48m ago",
    group: "Today",
  },
  {
    icon: Brain,
    title: "Focus preference saved to memory",
    detail: "Memory",
    when: "1h ago",
    group: "Today",
  },
  {
    icon: CalendarBlank,
    title: "Focus block moved to 18:00",
    detail: "Calendar",
    when: "2h ago",
    group: "Today",
  },
  {
    icon: Rocket,
    title: "Deploy preview ready for review",
    detail: "Engineering",
    when: "Yesterday",
    group: "Yesterday",
  },
  {
    icon: Users,
    title: "Design sync notes saved",
    detail: "Memory",
    when: "Yesterday",
    group: "Yesterday",
  },
  {
    icon: Target,
    title: "Focus session goal reached (50m)",
    detail: "Focus",
    when: "Yesterday",
    group: "Yesterday",
  },
  {
    icon: Clock,
    title: "Weekly review completed",
    detail: "Assistant",
    when: "Mon",
    group: "Earlier",
  },
]

/* ---------------- Settings ---------------- */

export type SettingsSection = {
  id: string
  title: string
  description: string
  icon: Icon
}

export const settingsSections: SettingsSection[] = [
  {
    id: "appearance",
    title: "Appearance",
    description: "Theme follows your system — toggle anytime from the header.",
    icon: Sun,
  },
  {
    id: "personality",
    title: "Assistant personality",
    description: "How H.A.R.V.E.Y sounds in briefs and summaries.",
    icon: ChatCircleText,
  },
  {
    id: "voice",
    title: "Voice preferences",
    description: "Used in voice mode (Module 5). Mock only — no mic access.",
    icon: Microphone,
  },
  {
    id: "notifications",
    title: "Notifications",
    description: "Local toggles for this prototype; nothing is sent anywhere.",
    icon: Bell,
  },
]

export const personalityOptions = ["Concise", "Balanced", "Detailed"] as const
export const voiceOptions = ["Default voice", "Calm", "Energetic"] as const

export { Gear, ListChecks }
