import type { HarveyState } from "@/components/harvey/harvey-types"

export type MessageRole = "user" | "harvey" | "collaborator"

export type Message = {
  id: string
  role: MessageRole
  content: string
  author?: string
  time: string
  /** Tool activity for Harvey replies (Module 22) — persisted with session. */
  tools?: Array<{ tool: string; detail: string; ok: boolean }>
}

/** NOTE: no seeded conversation. Sessions start empty and persist in
 *  localStorage (`harvey:chat-sessions`); see `lib/chat-sessions.ts`. */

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

export type { HarveyState }
