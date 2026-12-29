"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowUp,
  ChatCircleText,
  Circle,
  Microphone,
  Paperclip,
  Plus,
  SidebarSimple,
  Robot,
} from "@phosphor-icons/react"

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
import { Textarea } from "@/components/ui/textarea"
import {
  collaborators,
  initialMessages,
  sessionContext,
  type Message,
} from "@/lib/mock/assistant"
import { streamHarveyChat, type ChatMessage } from "@/lib/harvey-api"
import { readJson, writeJson } from "@/lib/local-store"
import { cn } from "@/lib/utils"

const PANEL_STORAGE_KEY = "harvey:assistant-panel-open"
const LEGACY_PANEL_STORAGE_KEY = "jarvis:assistant-panel-open"

const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

let idCounter = initialMessages.length

function nowTime() {
  return new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

function MessageBubble({ message }: { message: Message }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[75%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-primary-foreground shadow-[inset_0_1px_0_0_rgb(255_255_255/0.15),0_1px_2px_0_rgb(0_0_0/0.08)]">
          <p className="text-sm leading-relaxed">{message.content}</p>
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
      {isHarvey ? (
        <HarveyEntity state="idle" size={32} className="mt-0.5" />
      ) : (
        <Avatar className="mt-0.5 size-8 rounded-lg">
          <AvatarFallback className="rounded-lg bg-muted text-muted-foreground">
            <Robot weight="regular" className="size-4" />
          </AvatarFallback>
        </Avatar>
      )}
      <div className="max-w-[80%] min-w-0 rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-2.5 shadow-[inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[inset_0_1px_0_0_rgb(255_255_255/0.06)]">
        <p className="mb-1 flex items-center gap-2 text-xs font-medium">
          {isHarvey ? "H.A.R.V.E.Y" : (message.author ?? "Collaborator")}
          <span className="font-normal text-muted-foreground">
            {message.time}
          </span>
        </p>
        <p className="text-sm leading-relaxed">{message.content}</p>
      </div>
    </div>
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
  initialPrompt?: string
}) {
  const [messages, setMessages] = React.useState<Message[]>(initialMessages)
  const [draft, setDraft] = React.useState(initialPrompt ?? "")
  const [harveyState, setHarveyState] = React.useState<HarveyState>("idle")
  const [thinking, setThinking] = React.useState(false)
  const [panelOpen, setPanelOpen] = React.useState<boolean>(() => {
    const saved =
      readJson<boolean | null>(PANEL_STORAGE_KEY, null) ??
      readJson<boolean | null>(LEGACY_PANEL_STORAGE_KEY, null)
    return saved ?? false // collapsed by default; toggle in the header reopens it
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
      abortRef.current?.abort()
    },
    []
  )

  function insertContext(text: string) {
    setDraft((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text))
  }

  async function send(text?: string) {
    const content = (text ?? draft).trim()
    if (!content || thinking) return

    const userMessage: Message = {
      id: `m${++idCounter}`,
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

    setMessages((prev) => [...prev, userMessage])
    setDraft("")
    setThinking(true)
    setHarveyState("thinking")

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    const replyId = `m${++idCounter}`
    let replyText = ""
    let shown = false
    const pushReply = (patch: Partial<Message>) => {
      setMessages((prev) =>
        prev.some((m) => m.id === replyId)
          ? prev.map((m) => (m.id === replyId ? { ...m, ...patch } : m))
          : [
              ...prev,
              {
                id: replyId,
                role: "harvey" as const,
                content: patch.content ?? "",
                time: nowTime(),
              },
            ]
      )
    }

    try {
      await streamHarveyChat(history, {
        signal: controller.signal,
        onToken: (delta) => {
          replyText += delta
          if (!shown) {
            shown = true
            setThinking(false)
            setHarveyState("speaking")
          }
          pushReply({ content: replyText })
        },
      })
      if (!replyText.trim())
        replyText =
          "Hmm, I don't have an answer for that yet — try asking differently?"
      pushReply({ content: replyText })
      setThinking(false)
      setHarveyState("success")
      window.setTimeout(() => setHarveyState("idle"), 1400)
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return
      console.error("[assistant] chat stream failed", err)
      setThinking(false)
      setHarveyState("error")
      pushReply({
        content:
          "I can't reach my brain right now — the model service might be down. Check that the workspace is configured and try again in a moment.",
      })
      window.setTimeout(() => setHarveyState("idle"), 2400)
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
              <Badge variant="secondary" className="hidden sm:inline-flex">
                <ChatCircleText weight="regular" className="size-3.5" />
                {sessionContext.title}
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
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
            {thinking && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        <div className="px-2.5 lg:px-3">
          <div className="mx-auto flex w-full max-w-3xl items-center gap-1.5 rounded-xl border border-input bg-background/60 px-1.5 py-1.5 shadow-[inset_0_1px_2px_0_rgb(0_0_0/0.04)] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30 dark:bg-input/20">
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
              rows={1}
              className="max-h-32 min-h-9 flex-1 resize-none border-0 bg-transparent px-1.5 py-2 text-sm leading-5 shadow-none focus-visible:ring-0 dark:bg-transparent"
              aria-label="Message H.A.R.V.E.Y"
            />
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
            <CardTitle className="font-heading">Session context</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Session</span>
              <span className="font-medium">{sessionContext.title}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Started</span>
              <span>{sessionContext.started}</span>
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
