import {
  Brain,
  CalendarCheck,
  Code,
  Coffee,
  ListChecks,
  Rocket,
  type Icon,
} from "@phosphor-icons/react"

import type { HarveyState } from "@/components/harvey/harvey-types"

export type AttentionItem = {
  icon: Icon
  title: string
  meta: string
  href: string
}

export const needsAttention: AttentionItem[] = [
  {
    icon: ListChecks,
    title: "5 tasks due today",
    meta: "2 high priority",
    href: "/tasks",
  },
  {
    icon: CalendarCheck,
    title: "Design sync at 14:00",
    meta: "45m · Video call",
    href: "/assistant?q=Prep%20me%20for%20the%2014%3A00%20design%20sync",
  },
  {
    icon: Rocket,
    title: "Deploy preview awaiting review",
    meta: "jarvis-dashboard",
    href: "/engineering",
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

export const harveySuggestions: Suggestion[] = [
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

export const harveyStatus: {
  state: HarveyState
  headline: string
  subline: string
} = {
  state: "idle",
  headline: "All quiet. I'm ready when you are.",
  subline: "2 items need attention · next meeting at 14:00",
}
