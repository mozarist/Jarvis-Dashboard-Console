import {
  Brain,
  ChatCircleText,
  ClockCounterClockwise,
  Code,
  Gear,
  House,
  ListChecks,
  Microphone,
  Plugs,
  type Icon,
} from "@phosphor-icons/react"

export type CommandAction =
  | { kind: "navigate"; url: string }
  | { kind: "toggle-theme" }
  | { kind: "toggle-sidebar" }
  | { kind: "ask"; prompt: string }

export type CommandItem = {
  id: string
  group: "Navigate" | "Actions" | "Ask H.A.R.V.E.Y"
  label: string
  keywords?: string
  icon: Icon
  action: CommandAction
}

export const paletteCommands: CommandItem[] = [
  {
    id: "nav-home",
    group: "Navigate",
    label: "Home",
    keywords: "dashboard overview",
    icon: House,
    action: { kind: "navigate", url: "/" },
  },
  {
    id: "nav-assistant",
    group: "Navigate",
    label: "Assistant",
    keywords: "chat conversation",
    icon: ChatCircleText,
    action: { kind: "navigate", url: "/assistant" },
  },
  {
    id: "nav-tasks",
    group: "Navigate",
    label: "Tasks",
    keywords: "todo list",
    icon: ListChecks,
    action: { kind: "navigate", url: "/tasks" },
  },
  {
    id: "nav-apps",
    group: "Navigate",
    label: "Connected Apps",
    keywords: "integrations google github spotify",
    icon: Plugs,
    action: { kind: "navigate", url: "/connected-apps" },
  },
  {
    id: "nav-eng",
    group: "Navigate",
    label: "Engineering",
    keywords: "code projects opencode",
    icon: Code,
    action: { kind: "navigate", url: "/engineering" },
  },
  {
    id: "nav-memory",
    group: "Navigate",
    label: "Memory",
    keywords: "remember recall",
    icon: Brain,
    action: { kind: "navigate", url: "/memory" },
  },
  {
    id: "nav-activity",
    group: "Navigate",
    label: "Activity",
    keywords: "timeline history feed",
    icon: ClockCounterClockwise,
    action: { kind: "navigate", url: "/activity" },
  },
  {
    id: "nav-settings",
    group: "Navigate",
    label: "Settings",
    keywords: "preferences appearance",
    icon: Gear,
    action: { kind: "navigate", url: "/settings" },
  },

  {
    id: "act-voice",
    group: "Actions",
    label: "Start voice session",
    keywords: "voice talk speak microphone",
    icon: Microphone,
    action: { kind: "navigate", url: "/assistant/voice" },
  },

  {
    id: "ask-plan",
    group: "Ask H.A.R.V.E.Y",
    label: "Plan my day",
    icon: ListChecks,
    action: { kind: "ask", prompt: "Plan my day around today's meetings" },
  },
  {
    id: "ask-review",
    group: "Ask H.A.R.V.E.Y",
    label: "Review my latest commit",
    icon: Code,
    action: { kind: "ask", prompt: "Review my latest commit for issues" },
  },
  {
    id: "ask-brief",
    group: "Ask H.A.R.V.E.Y",
    label: "30-second morning brief",
    icon: Brain,
    action: { kind: "ask", prompt: "Give me a 30-second morning brief" },
  },
]

export const RECENT_COMMANDS_KEY = "harvey:recent-commands"
export const LEGACY_RECENT_COMMANDS_KEY = "jarvis:recent-commands"
export const MAX_RECENT_COMMANDS = 5
