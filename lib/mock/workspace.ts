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

export type TaskStatus = "todo" | "in-progress" | "done"
export type TaskPriority = "low" | "medium" | "high"

export type Task = {
  id: string
  title: string
  project: string
  due: string
  priority: TaskPriority
  status: TaskStatus
}

export const initialTasks: Task[] = [
  {
    id: "t1",
    title: "Review Q3 roadmap draft",
    project: "Planning",
    due: "Today · 12:00",
    priority: "high",
    status: "in-progress",
  },
  {
    id: "t2",
    title: "Fix sidebar cookie handling",
    project: "jarvis-dashboard",
    due: "Today · 15:00",
    priority: "high",
    status: "todo",
  },
  {
    id: "t3",
    title: "Prep design sync brief",
    project: "Design",
    due: "Today · 14:00",
    priority: "medium",
    status: "todo",
  },
  {
    id: "t4",
    title: "Summarize yesterday's engineering session",
    project: "Memory",
    due: "Tomorrow",
    priority: "medium",
    status: "todo",
  },
  {
    id: "t5",
    title: "Update focus block to 18:00",
    project: "Calendar",
    due: "Today",
    priority: "low",
    status: "done",
  },
  {
    id: "t6",
    title: "Book travel for design offsite",
    project: "Personal",
    due: "Fri",
    priority: "low",
    status: "todo",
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
