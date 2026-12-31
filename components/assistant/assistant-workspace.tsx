"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowUp,
  Brain,
  ChatCircleText,
  Check,
  Circle,
  CircleNotch,
  Microphone,
  Paperclip,
  Pause,
  Plus,
  SidebarSimple,
  Robot,
  SpeakerHigh,
  Trash,
  Warning,
  Wrench,
} from "@phosphor-icons/react"

import { MarkdownText } from "@/components/assistant/markdown-text"
import { HarveyEntity } from "@/components/harvey/harvey-entity"
import type { HarveyState } from "@/components/harvey/harvey-types"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  collaborators,
  sessionContext,
  type Message,
} from "@/lib/mock/assistant"
import { upcomingSchedule } from "@/lib/mock/home"
import { currentWorkspaceContext } from "@/lib/workspace-context"
import {
  extractMemoryFacts,
  fetchHarveyModels,
  fetchHarveyTools,
  streamHarveyChat,
  subscribeToolActivity,
  synthesizeSpeech,
  type ChatMessage,
  type LiveToolEvent,
} from "@/lib/harvey-api"
import {
  MEMORY_CATEGORIES,
  makeEntry,
  mergeExtracted,
  readMemory,
  writeMemory,
  type MemoryCategory,
} from "@/lib/memory"
import {
  blankSession,
  consumeNewSessionMark,
  loadCurrentId,
  loadSessions,
  notifySessionsChanged,
  saveCurrentId,
  saveSessions,
  titleFromMessages,
  type ChatSession,
} from "@/lib/chat-sessions"
import { readJson, writeJson } from "@/lib/local-store"
import { cn } from "@/lib/utils"

const PANEL_STORAGE_KEY = "harvey:assistant-panel-open"
const LEGACY_PANEL_STORAGE_KEY = "jarvis:assistant-panel-open"

const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

let msgCounter = 0

/** Unique across reloads — a module-level counter reset to 1000 collided
 *  with persisted message ids and made replies overwrite old bubbles. */
function newMessageId() {
  msgCounter += 1
  return `m${Date.now().toString(36)}-${msgCounter}`
}

function nowTime() {
  return new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

/** One audible message at a time (Module 21): "loading" while ElevenLabs
 *  synthesizes, "speaking" while audio plays, click again to stop. */
type SpeechState = { id: string; phase: "loading" | "speaking" } | null

/** Plain-text version of a bubble for TTS: markdown symbols shouldn't be
 *  read aloud ("star star bold"). Links keep their label, code keeps content. */
function stripForSpeech(text: string): string {
  return text
    .replace(/```[a-z]*\n?/gi, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#>]/g, "")
    .replace(/^\s*[-+]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
}

function MessageBubble({
  message,
  speech,
  onToggleSpeech,
  onRemember,
}: {
  message: Message
  /** Playback status for THIS bubble (only Harvey messages get a button). */
  speech?: SpeechState
  onToggleSpeech?: (message: Message) => void
  /** "Ingat ini" (Module 26): save this user message as a memory. */
  onRemember?: (message: Message) => void
}) {
  if (message.role === "user") {
    return (
      <div className="group flex items-end justify-end gap-1.5">
        {onRemember && (
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => onRemember(message)}
            aria-label="Ingat ini"
            title="Ingat ini — simpan ke Memory"
            className="mb-1 shrink-0 rounded-full text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground"
          >
            <Brain weight="regular" className="size-3.5" />
          </Button>
        )}
        <div className="max-w-[75%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-primary-foreground shadow-[inset_0_1px_0_0_rgb(255_255_255/0.15),0_1px_2px_0_rgb(0_0_0/0.08)]">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            {message.content}
          </p>
          <p className="mt-1 text-right text-[11px] opacity-70">
            {message.time}
          </p>
        </div>
      </div>
    )
  }

  const isHarvey = message.role === "harvey"
  return (
    <div className="flex items-start gap-3">
      <div className="flex flex-col items-center gap-1.5">
        {isHarvey ? (
          <HarveyEntity
            state="idle"
            size={32}
            trackEyes={false}
            className="mt-0.5"
          />
        ) : (
          <Avatar className="mt-0.5 size-8 rounded-lg">
            <AvatarFallback className="rounded-lg bg-muted text-muted-foreground">
              <Robot weight="regular" className="size-4" />
            </AvatarFallback>
          </Avatar>
        )}
        {isHarvey && onToggleSpeech && (
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => onToggleSpeech(message)}
            aria-pressed={speech ? true : false}
            aria-label={
              speech
                ? speech.phase === "loading"
                  ? "Cancel speech"
                  : "Stop speaking"
                : "Play message aloud"
            }
            title={
              speech
                ? speech.phase === "loading"
                  ? "Cancel"
                  : "Stop"
                : "Read aloud"
            }
            className="shrink-0 rounded-full text-muted-foreground hover:text-foreground"
          >
            {speech?.phase === "loading" ? (
              <CircleNotch weight="regular" className="animate-spin" />
            ) : speech ? (
              <Pause weight="regular" />
            ) : (
              <SpeakerHigh weight="regular" />
            )}
          </Button>
        )}
      </div>
      <div className="max-w-[80%] min-w-0 rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-2.5 shadow-[inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[inset_0_1px_0_0_rgb(255_255_255/0.06)]">
        <p className="mb-1 flex items-center gap-2 text-xs font-medium">
          {isHarvey ? "H.A.R.V.E.Y" : (message.author ?? "Collaborator")}
          <span className="font-normal text-muted-foreground">
            {message.time}
          </span>
        </p>
        <div className="text-sm leading-relaxed">
          <MarkdownText text={message.content} />
        </div>
        {isHarvey && message.tools && message.tools.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1" aria-label="Tools used">
            {message.tools.map((t, i) => (
              <li
                key={`${t.tool}-${i}`}
                className="flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <Wrench weight="regular" className="size-3.5 shrink-0" />
                <span className="font-mono">{t.tool}</span>
                {t.detail && (
                  <span className="min-w-0 truncate">· {t.detail}</span>
                )}
                {t.ok ? (
                  <Check
                    weight="regular"
                    className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-label="succeeded"
                  />
                ) : (
                  <Warning
                    weight="regular"
                    className="size-3.5 shrink-0 text-destructive"
                    aria-label="failed"
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

/** Live tool activity while a turn runs (Module 23) — ephemeral, shown only
 *  during the turn; persisted chips still come from traces (Module 22). */
type LiveTool = { tool: string; detail: string; running: boolean; ok: boolean }

function LiveToolActivity({ tools }: { tools: LiveTool[] }) {
  if (tools.length === 0) return null
  return (
    <ul className="flex flex-col gap-1" aria-label="H.A.R.V.E.Y is working">
      {tools.map((t, i) => (
        <li
          key={`${t.tool}-${i}`}
          className="flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          {t.running ? (
            <CircleNotch
              weight="regular"
              className="size-3.5 shrink-0 animate-spin"
            />
          ) : t.ok ? (
            <Check
              weight="regular"
              className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
            />
          ) : (
            <Warning
              weight="regular"
              className="size-3.5 shrink-0 text-destructive"
            />
          )}
          <span className="font-mono">{t.tool}</span>
          {t.detail && <span className="min-w-0 truncate">· {t.detail}</span>}
          <span className="sr-only">
            {t.running ? "running" : t.ok ? "done" : "failed"}
          </span>
        </li>
      ))}
    </ul>
  )
}

function TypingIndicator() {
  return (
    <div
      className="flex items-center gap-3"
      aria-label="H.A.R.V.E.Y is thinking"
    >
      <HarveyEntity state="thinking" size={32} className="mt-0.5" />
      <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </div>
    </div>
  )
}

const statusDot: Record<string, string> = {
  online: "bg-emerald-500",
  working: "bg-sky-500",
  idle: "bg-muted-foreground/40",
}

export function AssistantWorkspace({
  initialPrompt,
}: {
  /** Prompt arriving from Home (?q=). When set, a NEW session is created and
   *  the prompt is sent immediately (auto-send, ChatGPT-style). */
  initialPrompt?: string
}) {
  // Session semantics: ?q= always starts fresh; plain /assistant resumes the
  // last session (or a blank one). Empty sessions are never persisted.
  const bootRef = React.useRef<{
    sessions: ChatSession[]
    current: ChatSession
  } | null>(null)
  if (!bootRef.current) {
    const loaded = loadSessions()
    const currentId = loadCurrentId()
    const wantFresh = !!initialPrompt || consumeNewSessionMark()
    const resumed = loaded.find((s) => s.id === currentId) ?? loaded[0]
    bootRef.current = {
      sessions: loaded,
      current: wantFresh ? blankSession() : (resumed ?? blankSession()),
    }
  }

  const [sessions, setSessions] = React.useState<ChatSession[]>(
    () => bootRef.current!.sessions
  )
  const [current, setCurrent] = React.useState<ChatSession>(
    () => bootRef.current!.current
  )
  const [messages, setMessages] = React.useState<Message[]>(
    () => bootRef.current!.current.messages
  )
  const [draft, setDraft] = React.useState("")
  // "Tersimpan ke Memory" toast (Module 26) — manual save + auto-extract both.
  const [memoryNotice, setMemoryNotice] = React.useState(false)
  const [harveyState, setHarveyState] = React.useState<HarveyState>("idle")
  const [thinking, setThinking] = React.useState(false)
  // Live tool activity for the in-flight turn (Module 23). Ephemeral UI only.
  // "turnActive" spans the whole request (not just `thinking`): the agent
  // stream sends nothing until the final answer, so chips must stay visible
  // while tools run AND while tokens arrive.
  const [turnActive, setTurnActive] = React.useState(false)
  const [liveTools, setLiveTools] = React.useState<LiveTool[]>([])

  React.useEffect(() => {
    if (!turnActive) return
    const unsubscribe = subscribeToolActivity((event: LiveToolEvent) => {
      setLiveTools((prev) => {
        if (event.phase === "start") {
          return [
            ...prev,
            { tool: event.tool, detail: event.detail, running: true, ok: true },
          ]
        }
        // End: mark the most recent running entry for this tool.
        const idx = prev
          .map((t, i) => ({ t, i }))
          .reverse()
          .find(({ t }) => t.tool === event.tool && t.running)?.i
        if (idx === undefined) return prev
        return prev.map((t, i) =>
          i === idx ? { ...t, running: false, ok: event.ok } : t
        )
      })
    })
    return () => {
      unsubscribe()
      setLiveTools([])
    }
  }, [turnActive])
  // Model picker: catalog from /api/models (server allowlist). Per-session:
  // stored on the session, applied from the next turn onward.
  const [modelOptions, setModelOptions] = React.useState<string[]>([])
  const [defaultModel, setDefaultModel] = React.useState<string | null>(null)
  // Per-message read-aloud (Module 21): one audible message at a time, same
  // ElevenLabs proxy as voice mode. The audio element + object URL are
  // module-level singletons so playback survives re-renders.
  const [speech, setSpeech] = React.useState<SpeechState>(null)
  const speechAudioRef = React.useRef<HTMLAudioElement | null>(null)
  const speechUrlRef = React.useRef<string | null>(null)
  const speechTokenRef = React.useRef(0)
  const [speechNotice, setSpeechNotice] = React.useState<string | null>(null)

  React.useEffect(() => {
    let alive = true
    fetchHarveyModels().then((data) => {
      if (!alive || !data) return
      setModelOptions(data.models)
      setDefaultModel(data.default)
    })
    return () => {
      alive = false
    }
  }, [])

  const activeModel = current.model ?? defaultModel ?? undefined

  function changeModel(next: string | null) {
    if (!next) return
    const updated: ChatSession = { ...current, model: next }
    setCurrent(updated)
    setSessions((prev) => persist(updated, prev))
  }
  const [panelOpen, setPanelOpen] = React.useState<boolean>(() => {
    // Collapsed by default (Module 11 decision). A saved value only wins on
    // an explicit toggle; a stale legacy `true` from the pre-rebrand key must
    // not reopen the panel on every visit — migrate it once, then drop it.
    const saved = readJson<boolean | null>(PANEL_STORAGE_KEY, null)
    if (saved !== null) return saved
    const legacy = readJson<boolean | null>(LEGACY_PANEL_STORAGE_KEY, null)
    if (legacy !== null) {
      writeJson(PANEL_STORAGE_KEY, false)
      try {
        window.localStorage.removeItem(LEGACY_PANEL_STORAGE_KEY)
      } catch {
        // storage unavailable — panel simply stays closed
      }
    }
    return false
  })

  function togglePanel() {
    setPanelOpen((prev) => {
      writeJson(PANEL_STORAGE_KEY, !prev)
      return !prev
    })
  }
  const bottomRef = React.useRef<HTMLDivElement>(null)
  const abortRef = React.useRef<AbortController | null>(null)
  const composerRef = React.useRef<HTMLTextAreaElement>(null)

  // ChatGPT-style: typing anywhere on this page redirects into the composer.
  // Only plain character keys (not shortcuts, not while a dialog/menu/popover
  // is open, not when a field already has focus).
  React.useEffect(() => {
    function isTypingTarget(t: EventTarget | null) {
      const el = t as HTMLElement | null
      if (!el) return false
      const tag = el.tagName
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        el.isContentEditable ||
        el.getAttribute("role") === "textbox" ||
        !!el.closest(
          '[role="dialog"],[data-slot="popover-content"],[data-slot="select-content"],[data-slot="dropdown-menu-content"],[cmdk-root]'
        )
      )
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key.length !== 1) return // letters, digits, punctuation, space only
      if (isTypingTarget(e.target)) return
      if (document.querySelector('[role="dialog"][data-state="open"]')) return
      const ta = composerRef.current
      if (!ta) return
      e.preventDefault()
      ta.focus()
      // Synthetic keydowns don't insert text into a controlled textarea, so
      // append the character through state (caret lands at the end).
      setDraft((prev) => prev + e.key)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [messages, thinking])

  React.useEffect(
    () => () => {
      // Don't abort the in-flight turn on cleanup: React StrictMode runs
      // mount→cleanup→mount in dev, which used to kill the Home `?q=` auto-send
      // and leave the composer stuck "thinking". Explicit New chat / session
      // switch still abort via abortRef.
      speechAudioRef.current?.pause()
      if (speechUrlRef.current) URL.revokeObjectURL(speechUrlRef.current)
    },
    []
  )

  function stopSpeech() {
    speechTokenRef.current += 1
    speechAudioRef.current?.pause()
    speechAudioRef.current?.removeAttribute("src")
    if (speechUrlRef.current) {
      URL.revokeObjectURL(speechUrlRef.current)
      speechUrlRef.current = null
    }
    setSpeech(null)
  }

  /** Toggle read-aloud for one Harvey message: synthesize the whole bubble
   *  via /api/tts, then play it. Clicking the same message again (or another
   *  one) stops/replaces playback. */
  async function toggleSpeech(message: Message) {
    if (speech?.id === message.id) {
      stopSpeech()
      return
    }
    stopSpeech()
    setSpeechNotice(null)
    const token = ++speechTokenRef.current
    setSpeech({ id: message.id, phase: "loading" })
    try {
      const url = await synthesizeSpeech(stripForSpeech(message.content))
      if (speechTokenRef.current !== token) {
        URL.revokeObjectURL(url)
        return
      }
      if (!speechAudioRef.current) speechAudioRef.current = new Audio()
      const audio = speechAudioRef.current
      audio.onended = () => stopSpeech()
      audio.onerror = () => stopSpeech()
      speechUrlRef.current = url
      audio.src = url
      await audio.play()
      setSpeech({ id: message.id, phase: "speaking" })
    } catch (err) {
      if (speechTokenRef.current !== token) return
      console.error("[assistant] read-aloud failed", err)
      setSpeech(null)
      setSpeechNotice(
        "Speech isn't configured yet — add your ElevenLabs key + voice ID as HARVEY_TTS_API_KEY / HARVEY_TTS_VOICE_ID in .env.local, then restart the dev server."
      )
    }
  }

  // Explicit persistence (called from mutation points, not an effect — the
  // lint rule bans setState-in-effect; storage is an external system).
  const persist = React.useCallback(
    (session: ChatSession, list: ChatSession[]) => {
      const rest = list.filter((s) => s.id !== session.id)
      const next = session.messages.length > 0 ? [session, ...rest] : rest
      next.sort((a, b) => b.updatedAt - a.updatedAt)
      saveSessions(next)
      saveCurrentId(session.messages.length > 0 ? session.id : null)
      // Deferred: persist runs inside a setState updater (render phase), and
      // notifying the sidebar synchronously triggers setState-during-render.
      queueMicrotask(notifySessionsChanged)
      return next
    },
    []
  )

  // Ctrl/Cmd+Shift+O (ChatGPT's new-chat chord): fresh chat + composer focus.
  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "o"
      ) {
        e.preventDefault()
        startNewChat()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  // Auto-send the Home prompt exactly once.
  const autoSentRef = React.useRef(false)
  React.useEffect(() => {
    if (!initialPrompt || autoSentRef.current) return
    autoSentRef.current = true
    // Drop ?q from the URL after consuming it so refresh doesn't replay.
    window.history.replaceState(null, "", "/assistant")
    void send(initialPrompt)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt])

  function startNewChat() {
    abortRef.current?.abort()
    stopSpeech()
    const fresh = blankSession()
    setCurrent(fresh)
    setMessages([])
    setDraft("")
    setThinking(false)
    setHarveyState("idle")
    saveCurrentId(null)
    notifySessionsChanged()
    composerRef.current?.focus()
  }

  function openSession(id: string) {
    const target = sessions.find((s) => s.id === id)
    if (!target || target.id === current.id) return
    abortRef.current?.abort()
    stopSpeech()
    setCurrent(target)
    setMessages(target.messages)
    setThinking(false)
    setHarveyState("idle")
    saveCurrentId(target.id)
    notifySessionsChanged()
  }

  function deleteSession(id: string) {
    if (id === current.id) stopSpeech()
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id)
      saveSessions(next)
      return next
    })
    notifySessionsChanged()
    if (id === current.id) {
      const fresh = blankSession()
      setCurrent(fresh)
      setMessages([])
      setThinking(false)
      saveCurrentId(null)
    }
  }

  function insertContext(text: string) {
    setDraft((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text))
  }

  /** Manual save (Module 26): "Ingat ini" on a user bubble stores the whole
   *  message as a Preference until categorized on the Memory page. */
  function rememberMessage(message: Message) {
    const body = message.content.trim()
    if (!body) return
    const entry = makeEntry({
      title: body.length > 60 ? `${body.slice(0, 57)}…` : body,
      body,
      category: "Preference",
      source: "manual",
    })
    writeMemory([entry, ...readMemory()])
    setMemoryNotice(true)
    window.setTimeout(() => setMemoryNotice(false), 2600)
  }

  /** Auto-extract (Module 26): ask the proxy for durable facts from the
   *  finished turn, merge into memory. Fire-and-forget; silent on failure. */
  async function rememberFromTurn(userText: string, assistantText: string) {
    if (!userText.trim() || !assistantText.trim()) return
    const raw = await extractMemoryFacts(userText, assistantText)
    const facts = raw
      .filter(
        (f) =>
          f &&
          typeof f.title === "string" &&
          typeof f.body === "string" &&
          (MEMORY_CATEGORIES as readonly string[]).includes(f.category)
      )
      .map((f) => ({
        title: f.title,
        body: f.body,
        category: f.category as MemoryCategory,
      }))
    if (facts.length === 0) return
    const { entries, added } = mergeExtracted(readMemory(), facts)
    writeMemory(entries)
    if (added > 0) {
      setMemoryNotice(true)
      window.setTimeout(() => setMemoryNotice(false), 2600)
    }
  }

  async function send(text?: string) {
    const content = (text ?? draft).trim()
    if (!content || thinking) return

    const userMessage: Message = {
      id: newMessageId(),
      role: "user",
      content,
      time: nowTime(),
    }
    const history: ChatMessage[] = [
      ...messages
        .filter((m) => m.role === "user" || m.role === "harvey")
        .map((m) => ({
          role:
            m.role === "harvey" ? ("assistant" as const) : ("user" as const),
          content: m.content,
        })),
      { role: "user", content },
    ]

    const withUser = [...messages, userMessage]
    setMessages(withUser)
    const sessionWithUser: ChatSession = {
      ...current,
      messages: withUser,
      title: titleFromMessages(withUser),
      updatedAt: Date.now(),
    }
    setCurrent(sessionWithUser)
    setSessions((prev) => persist(sessionWithUser, prev))
    setDraft("")
    setThinking(true)
    setHarveyState("thinking")

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    const replyId = newMessageId()
    let replyText = ""
    let shown = false
    let latestMessages = withUser
    const applyReply = (
      finalContent: string,
      tools?: Array<{ tool: string; detail: string; ok: boolean }>
    ) => {
      const exists = latestMessages.some((m) => m.id === replyId)
      const next = exists
        ? latestMessages.map((m) =>
            m.id === replyId
              ? { ...m, content: finalContent, tools: tools ?? m.tools }
              : m
          )
        : [
            ...latestMessages,
            {
              id: replyId,
              role: "harvey" as const,
              content: finalContent,
              time: nowTime(),
              ...(tools ? { tools } : {}),
            },
          ]
      latestMessages = next
      setMessages(next)
      const nextSession: ChatSession = {
        ...sessionWithUser,
        messages: next,
        title: titleFromMessages(next),
        updatedAt: Date.now(),
      }
      setCurrent(nextSession)
      setSessions((prev) => persist(nextSession, prev))
    }

    try {
      setTurnActive(true)
      await streamHarveyChat(history, {
        signal: controller.signal,
        model: activeModel,
        // Fresh workspace snapshot every turn (Module 24) — Tasks + schedule
        // from this browser, injected into the prompt server-side.
        context: currentWorkspaceContext(upcomingSchedule),
        onToken: (delta) => {
          replyText += delta
          if (!shown) {
            shown = true
            setThinking(false)
            setHarveyState("speaking")
          }
          applyReply(replyText)
        },
      })
      if (!replyText.trim())
        replyText =
          "Hmm, I don't have an answer for that yet — try asking differently?"
      applyReply(replyText)
      // Tool activity (Module 22): the agent stream carries final text only;
      // ask the proxy which tools this turn used and attach them to the reply.
      const tools = await fetchHarveyTools(content)
      if (tools.length > 0 && !controller.signal.aborted) {
        applyReply(replyText, tools)
      }
      setThinking(false)
      setHarveyState("success")
      window.setTimeout(() => setHarveyState("idle"), 1400)

      // Memory auto-extract (Module 26): fire-and-forget after the reply —
      // never blocks the turn; failures just mean "nothing new remembered".
      void rememberFromTurn(content, replyText)
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return
      console.error("[assistant] chat stream failed", err)
      setThinking(false)
      setHarveyState("error")
      applyReply(
        "I can't reach my brain right now — the model service might be down. Check that the workspace is configured and try again in a moment."
      )
      window.setTimeout(() => setHarveyState("idle"), 2400)
    } finally {
      setTurnActive(false)
    }
  }

  return (
    // Fixed height: viewport minus fixed topbar (3.5rem) and main padding.
    // The card height never changes; messages scroll inside the ScrollArea.
    <div
      className={cn(
        "grid h-[calc(100svh-3.5rem-2rem)] min-h-0 items-stretch gap-4 lg:h-[calc(100svh-3.5rem-3rem)]",
        panelOpen ? "lg:grid-cols-[1fr_300px]" : "lg:grid-cols-1"
      )}
    >
      {/* Conversation — fixed height; message list scrolls inside. */}
      <Card className={cn(tactileCard, "flex h-full min-h-0 flex-col")}>
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-3">
            {/* Compact: plain entity only. The full visualizer enforces min-h-40
                in ambient mode — far too tall for a chat header row. */}
            <HarveyEntity state={harveyState} size={44} className="shrink-0" />
            <div className="flex flex-col">
              <CardTitle className="font-sans text-base font-medium">
                H.A.R.V.E.Y
              </CardTitle>
              <span className="text-xs text-muted-foreground">
                Your Assistant ·{" "}
                <span className="capitalize">{harveyState}</span>
              </span>
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <Badge
                variant="secondary"
                className="hidden max-w-44 sm:inline-flex"
              >
                <ChatCircleText
                  weight="regular"
                  className="size-3.5 shrink-0"
                />
                <span className="truncate">{current.title}</span>
              </Badge>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={togglePanel}
                aria-pressed={panelOpen}
                aria-label={
                  panelOpen ? "Hide session panel" : "Show session panel"
                }
                title={panelOpen ? "Hide session panel" : "Show session panel"}
                className="hidden shrink-0 lg:inline-flex"
              >
                <SidebarSimple weight="regular" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <ScrollArea className="min-h-0 flex-1 overflow-hidden">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 lg:p-5">
            {messages.length === 0 && !thinking ? (
              <div className="flex flex-col items-center gap-3 py-16 text-center">
                <HarveyEntity state="idle" size={64} />
                <p className="text-sm font-medium">How can I help?</p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  Ask about your day, pull up a note, or start planning
                  something — this chat stays saved in your browser.
                </p>
              </div>
            ) : (
              <>
                {messages.map((m) => (
                  <MessageBubble
                    key={m.id}
                    message={m}
                    speech={speech?.id === m.id ? speech : null}
                    onToggleSpeech={toggleSpeech}
                    onRemember={rememberMessage}
                  />
                ))}
                {memoryNotice && (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Brain weight="regular" className="size-3.5" />
                    Tersimpan ke Memory
                  </p>
                )}
                {thinking && <TypingIndicator />}
                {turnActive && liveTools.length > 0 && (
                  <LiveToolActivity tools={liveTools} />
                )}
                {thinking && liveTools.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Harvey lagi mikir — kalau pakai tool, aktivitasnya muncul di
                    sini.
                  </p>
                )}
              </>
            )}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        <div className="px-2.5 lg:px-3">
          {/* Composer (OpenCode-style): textarea on top, toolbar row below. */}
          <div className="mx-auto flex w-full max-w-3xl flex-col rounded-xl border border-input bg-background/60 shadow-[inset_0_1px_2px_0_rgb(0_0_0/0.04)] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30 dark:bg-input/20">
            <Textarea
              ref={composerRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
              placeholder="Message H.A.R.V.E.Y…"
              rows={2}
              className="max-h-32 min-h-12 w-full resize-none border-0 bg-transparent px-3 pt-2.5 pb-1 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent"
              aria-label="Message H.A.R.V.E.Y"
            />
            {speechNotice && (
              <p className="px-3 pt-1 text-xs text-muted-foreground">
                {speechNotice}
              </p>
            )}
            <div className="flex items-center gap-1 px-1.5 pb-1.5">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Attach context"
                      className="shrink-0"
                    />
                  }
                >
                  <Plus weight="regular" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" side="top">
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      onClick={() =>
                        insertContext(
                          "[Attached memory: Focus blocks after 18:00]"
                        )
                      }
                    >
                      <Paperclip weight="regular" />
                      Attach memory note
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        insertContext("[Attached task: Review Q3 roadmap]")
                      }
                    >
                      <Paperclip weight="regular" />
                      Attach task
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        insertContext("[Attached: Design sync · today 14:00]")
                      }
                    >
                      <Paperclip weight="regular" />
                      Attach schedule item
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>

              <Select
                value={activeModel ?? ""}
                onValueChange={changeModel}
                disabled={modelOptions.length === 0}
              >
                <SelectTrigger
                  size="sm"
                  className="w-auto max-w-56 border-transparent bg-transparent shadow-none hover:bg-muted/60"
                  aria-label="Model"
                >
                  <SelectValue placeholder="Model" />
                </SelectTrigger>
                <SelectContent align="start">
                  {modelOptions.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <span className="flex-1" />

              <Button
                variant="ghost"
                size="icon-sm"
                render={<Link href="/assistant/voice" />}
                aria-label="Open voice mode"
                className="shrink-0"
              >
                <Microphone weight="regular" />
              </Button>
              <Button
                size="icon-sm"
                onClick={() => send()}
                disabled={!draft.trim() || thinking}
                aria-label="Send message"
                className="shrink-0 shadow-[inset_0_1px_0_0_rgb(255_255_255/0.2)] active:translate-y-px"
              >
                <ArrowUp weight="regular" />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Session context — collapsible on desktop via header toggle */}
      <aside
        className={cn(
          "flex-col gap-4 overflow-y-auto pr-0.5",
          panelOpen ? "flex" : "hidden lg:hidden"
        )}
        aria-hidden={!panelOpen}
      >
        <Card size="sm" className={tactileCard}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="font-heading">Chats</CardTitle>
              <Button
                size="xs"
                variant="outline"
                onClick={startNewChat}
                className="gap-1"
              >
                <Plus weight="regular" />
                New chat
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            {sessions.length === 0 ? (
              <p className="py-2 text-xs text-muted-foreground">
                No saved chats yet — send a message and it will show up here.
              </p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  className={cn(
                    "group flex items-center gap-2 rounded-lg px-2 py-1.5",
                    s.id === current.id ? "bg-muted" : "hover:bg-muted/60"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => openSession(s.id)}
                    className="min-w-0 flex-1 text-left"
                    aria-current={s.id === current.id ? "true" : undefined}
                  >
                    <span className="block truncate text-sm font-medium">
                      {s.title}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      {new Date(s.updatedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                      {" · "}
                      {s.messages.length} messages
                    </span>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => deleteSession(s.id)}
                    aria-label={`Delete chat "${s.title}"`}
                    className="shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Trash weight="regular" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card size="sm" className={tactileCard}>
          <CardHeader>
            <CardTitle className="font-heading">Session context</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Session</span>
              <span className="font-medium">{current.title}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Started</span>
              <span>
                {new Date(current.createdAt).toLocaleString("en-GB", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Model</span>
              <span className="font-medium">{activeModel ?? "—"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Persona</span>
              <span>{sessionContext.persona}</span>
            </div>
            <Separator />
            <ul className="flex flex-col gap-1.5">
              {sessionContext.items.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-muted-foreground"
                >
                  <Circle
                    weight="fill"
                    className="mt-1.5 size-1.5 shrink-0 text-primary/60"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card size="sm" className={tactileCard}>
          <CardHeader>
            <CardTitle className="font-heading">Collaborators</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {collaborators.map((c) => (
              <div key={c.name} className="flex items-center gap-3">
                <div className="relative">
                  <Avatar className="size-9 rounded-lg">
                    <AvatarFallback className="rounded-lg">
                      {c.initials}
                    </AvatarFallback>
                  </Avatar>
                  <span
                    className={cn(
                      "absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-card",
                      statusDot[c.status]
                    )}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{c.name}</p>
                  <p className="truncate text-xs text-muted-foreground capitalize">
                    {c.role} · {c.status}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </aside>
    </div>
  )
}
