import type { HarveyState } from "@/components/harvey/harvey-types"

export type MessageRole = "user" | "harvey" | "collaborator"

export type Message = {
  id: string
  role: MessageRole
  content: string
  author?: string
  time: string
}

export const initialMessages: Message[] = [
  {
    id: "m1",
    role: "user",
    content: "Morning, H.A.R.V.E.Y. What needs my attention today?",
    time: "09:12",
  },
  {
    id: "m2",
    role: "harvey",
    content:
      "Two things: the design sync at 14:00 overlaps your focus block, and your roadmap review is still open. I drafted a rebalanced plan — want me to move focus to 18:00?",
    time: "09:12",
  },
  {
    id: "m3",
    role: "collaborator",
    author: "OpenCode",
    content:
      "Pushed a fix for the sidebar cookie handling. Ready for your review when you are.",
    time: "09:14",
  },
  {
    id: "m4",
    role: "user",
    content: "Yes, move it. And summarize yesterday's engineering session.",
    time: "09:15",
  },
]

export type Collaborator = {
  name: string
  role: string
  status: "online" | "working" | "idle"
  initials: string
}

export const collaborators: Collaborator[] = [
  {
    name: "OpenCode",
    role: "Engineering session",
    status: "working",
    initials: "OC",
  },
  {
    name: "Calendar",
    role: "Schedule source",
    status: "online",
    initials: "CA",
  },
]

export const sessionContext = {
  title: "Daily planning",
  started: "Started 09:12",
  persona: "Concise · proactive",
  items: [
    "Focus block moved to 18:00",
    "Roadmap review drafted",
    "Engineering session summarized",
  ],
}

/** Deterministic mock Harvey reply — cycles by turn count, no LLM. */
export function mockHarveyReply(turn: number, prompt: string): string {
  const replies = [
    `Got it — noted: "${truncate(prompt)}". I'll fold that into today's plan and keep the focus block at 18:00.`,
    `On it. I've queued that against your Tasks and Engineering context. Anything else before the 14:00 sync?`,
    `Done. Summary saved to Memory so we can recall it later. Want a 30-second brief before your meeting?`,
    `Understood. I'll surface it in tomorrow's greeting if it still needs attention.`,
  ]
  return replies[Math.abs(turn) % replies.length]
}

function truncate(text: string, max = 48) {
  const clean = text.trim().replace(/\s+/g, " ")
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
}

export type { HarveyState }
