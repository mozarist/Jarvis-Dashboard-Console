import { readJson, writeJson } from "@/lib/local-store"
import type { Message } from "@/lib/mock/assistant"

export const SESSIONS_STORAGE_KEY = "harvey:chat-sessions"
export const CURRENT_SESSION_KEY = "harvey:chat-current"

/** One conversation. Messages are user/harvey only (collaborators are demo
 *  content, never part of a persisted session). */
export type ChatSession = {
  id: string
  title: string
  model?: string
  createdAt: number
  updatedAt: number
  messages: Message[]
}

let counter = 0

export function newSessionId(): string {
  counter += 1
  return `s${Date.now().toString(36)}-${counter}`
}

export function blankSession(): ChatSession {
  const now = Date.now()
  return {
    id: newSessionId(),
    title: "New chat",
    createdAt: now,
    updatedAt: now,
    messages: [],
  }
}

export function titleFromMessages(messages: Message[]): string {
  const first = messages.find((m) => m.role === "user")
  if (!first) return "New chat"
  const clean = first.content.trim().replace(/\s+/g, " ")
  return clean.length > 40 ? `${clean.slice(0, 40)}…` : clean
}

function isValidSession(x: unknown): x is ChatSession {
  if (!x || typeof x !== "object") return false
  const s = x as Partial<ChatSession>
  return (
    typeof s.id === "string" &&
    typeof s.title === "string" &&
    typeof s.createdAt === "number" &&
    typeof s.updatedAt === "number" &&
    Array.isArray(s.messages)
  )
}

/** Older builds reused ids after reload; make duplicated ids unique on read
 *  so React keys stay stable and new replies never overwrite old bubbles. */
function dedupeMessageIds(messages: Message[]): Message[] {
  const seen = new Set<string>()
  return messages.map((m) => {
    if (!seen.has(m.id)) {
      seen.add(m.id)
      return m
    }
    let id = `${m.id}-dup${seen.size}`
    while (seen.has(id)) id += "x"
    seen.add(id)
    return { ...m, id }
  })
}

export function loadSessions(): ChatSession[] {
  const raw = readJson<unknown>(SESSIONS_STORAGE_KEY, [])
  if (!Array.isArray(raw)) return []
  return raw
    .filter(isValidSession)
    .map((s) => ({
      ...s,
      messages: dedupeMessageIds(s.messages.filter(isValidSessionMessage)),
    }))
    .filter((s) => s.messages.length > 0)
    .sort((a, b) => b.updatedAt - a.updatedAt)
}

function isValidSessionMessage(x: unknown): x is Message {
  if (!x || typeof x !== "object") return false
  const m = x as Partial<Message>
  if (
    typeof m.id !== "string" ||
    typeof m.content !== "string" ||
    typeof m.time !== "string" ||
    (m.role !== "user" && m.role !== "harvey")
  ) {
    return false
  }
  // Tool chips are decoration — drop malformed entries, keep the message.
  if (m.tools !== undefined) {
    if (!Array.isArray(m.tools)) return false
    m.tools = m.tools.filter(
      (t) =>
        t &&
        typeof t === "object" &&
        typeof (t as { tool?: unknown }).tool === "string" &&
        typeof (t as { ok?: unknown }).ok === "boolean"
    ) as Message["tools"]
  }
  return true
}

export function saveSessions(sessions: ChatSession[]) {
  // Empty sessions are never persisted (ChatGPT-style: no ghost chats).
  writeJson(
    SESSIONS_STORAGE_KEY,
    sessions.filter((s) => s.messages.length > 0)
  )
}

export function loadCurrentId(): string | null {
  return readJson<string | null>(CURRENT_SESSION_KEY, null)
}

export function saveCurrentId(id: string | null) {
  writeJson(CURRENT_SESSION_KEY, id)
}

/** Sentinel: "start blank on next /assistant visit" — distinct from `null`
 *  (never chosen → resume latest). Written by the sidebar New chat button. */
export const NEW_SESSION_SENTINEL = "__new__"

export function markNewSession() {
  writeJson(CURRENT_SESSION_KEY, NEW_SESSION_SENTINEL)
}

export function consumeNewSessionMark(): boolean {
  if (loadCurrentId() !== NEW_SESSION_SENTINEL) return false
  saveCurrentId(null)
  return true
}

/** Custom event dispatched when chats change, so other client surfaces
 *  (sidebar recents) re-read storage without a page reload. */
export const SESSIONS_CHANGED_EVENT = "harvey:sessions-changed"

export function notifySessionsChanged() {
  window.dispatchEvent(new CustomEvent(SESSIONS_CHANGED_EVENT))
}
