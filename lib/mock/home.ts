import {
  Brain,
  CalendarCheck,
  CheckCircle,
  Code,
  Coffee,
  Fire,
  ListChecks,
  Rocket,
  Target,
  Users,
  type Icon,
} from "@phosphor-icons/react"

import type { JarvisState } from "@/components/jarvis/jarvis-types"

export type OverviewCard = {
  label: string
  value: string
  hint: string
  icon: Icon
}

export const overviewCards: OverviewCard[] = [
  {
    label: "Tasks due today",
    value: "5",
    hint: "2 high priority",
    icon: ListChecks,
  },
  { label: "Focus time", value: "3h 20m", hint: "Goal 5h", icon: Fire },
  { label: "Meetings", value: "2", hint: "Next at 14:00", icon: CalendarCheck },
  {
    label: "Memory recall",
    value: "128",
    hint: "12 new this week",
    icon: Brain,
  },
]

export type ActivityItem = {
  icon: Icon
  title: string
  meta: string
  when: string
}

export const recentActivity: ActivityItem[] = [
  {
    icon: CheckCircle,
    title: "Completed 'Review Q3 roadmap'",
    meta: "Tasks",
    when: "12m ago",
  },
  {
    icon: Code,
    title: "Committed fix in jarvis-dashboard",
    meta: "Engineering",
    when: "48m ago",
  },
  {
    icon: Users,
    title: "Design sync notes saved to memory",
    meta: "Memory",
    when: "2h ago",
  },
  {
    icon: Target,
    title: "Focus session goal reached (50m)",
    meta: "Focus",
    when: "3h ago",
  },
  {
    icon: Rocket,
    title: "Deploy preview ready for review",
    meta: "Engineering",
    when: "Yesterday",
  },
]

export type ScheduleItem = {
  time: string
  title: string
  meta: string
}

export const upcomingSchedule: ScheduleItem[] = [
  { time: "14:00", title: "Design sync", meta: "Video call · 45m" },
  {
    time: "16:30",
    title: "Engineering session",
    meta: "OpenCode · jarvis-dashboard",
  },
  { time: "18:00", title: "Focus block", meta: "Deep work · 90m" },
  { time: "20:00", title: "Review day & plan tomorrow", meta: "Personal" },
]

export type Suggestion = {
  icon: Icon
  label: string
  prompt: string
}

export const jarvisSuggestions: Suggestion[] = [
  {
    icon: ListChecks,
    label: "Plan my day",
    prompt: "Plan my day around today's meetings",
  },
  {
    icon: Code,
    label: "Review code",
    prompt: "Review my latest commit for issues",
  },
  {
    icon: Brain,
    label: "Recall context",
    prompt: "What did we decide about the sidebar?",
  },
  {
    icon: Coffee,
    label: "Quick brief",
    prompt: "Give me a 30-second morning brief",
  },
]

export const jarvisStatus: {
  state: JarvisState
  headline: string
  subline: string
} = {
  state: "idle",
  headline: "All quiet. I'm ready when you are.",
  subline: "2 items need attention · next meeting at 14:00",
}
