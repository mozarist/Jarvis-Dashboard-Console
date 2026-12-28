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
  Robot,
} from "@phosphor-icons/react"

import { JarvisEntity } from "@/components/jarvis/jarvis-entity"
import type { JarvisState } from "@/components/jarvis/jarvis-types"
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
  mockJarvisReply,
  sessionContext,
  type Message,
} from "@/lib/mock/assistant"
import { cn } from "@/lib/utils"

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

  const isJarvis = message.role === "jarvis"
  return (
    <div className="flex items-start gap-3">
      {isJarvis ? (
        <JarvisEntity state="idle" size={32} className="mt-0.5" />
      ) : (
        <Avatar className="mt-0.5 size-8 rounded-lg">
          <AvatarFallback className="rounded-lg bg-muted text-muted-foreground">
            <Robot weight="regular" className="size-4" />
          </AvatarFallback>
        </Avatar>
      )}
      <div className="max-w-[80%] min-w-0 rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-2.5 shadow-[inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[inset_0_1px_0_0_rgb(255_255_255/0.06)]">
        <p className="mb-1 flex items-center gap-2 text-xs font-medium">
          {isJarvis ? "J.A.R.V.I.S" : (message.author ?? "Collaborator")}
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
      aria-label="J.A.R.V.I.S is thinking"
    >
      <JarvisEntity state="thinking" size={32} className="mt-0.5" />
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
  const [jarvisState, setJarvisState] = React.useState<JarvisState>("idle")
  const [thinking, setThinking] = React.useState(false)
  const turnRef = React.useRef(0)
  const bottomRef = React.useRef<HTMLDivElement>(null)
  const timerRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [messages, thinking])

  React.useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    },
    []
  )

  function insertContext(text: string) {
    setDraft((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text))
  }

  function send(text?: string) {
    const content = (text ?? draft).trim()
    if (!content || thinking) return

    const userMessage: Message = {
      id: `m${++idCounter}`,
      role: "user",
      content,
      time: nowTime(),
    }
    setMessages((prev) => [...prev, userMessage])
    setDraft("")
    setThinking(true)
    setJarvisState("thinking")

    const turn = turnRef.current++
    timerRef.current = window.setTimeout(() => {
      const reply: Message = {
        id: `m${++idCounter}`,
        role: "jarvis",
        content: mockJarvisReply(turn, content),
        time: nowTime(),
      }
      setMessages((prev) => [...prev, reply])
      setThinking(false)
      setJarvisState("success")
      window.setTimeout(() => setJarvisState("idle"), 1400)
    }, 900)
  }

  return (
    <div className="grid min-h-0 flex-1 items-stretch gap-4 lg:grid-cols-[1fr_300px]">
      {/* Conversation — fills available height; message list scrolls inside. */}
      <Card
        className={cn(tactileCard, "flex min-h-[60svh] flex-col lg:min-h-0")}
      >
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-3">
            {/* Compact: plain entity only. The full visualizer enforces min-h-40
                in ambient mode — far too tall for a chat header row. */}
            <JarvisEntity state={jarvisState} size={44} className="shrink-0" />
            <div className="flex flex-col">
              <CardTitle className="font-sans text-base font-medium">
                J.A.R.V.I.S
              </CardTitle>
              <span className="text-xs text-muted-foreground">
                Your Assistant ·{" "}
                <span className="capitalize">{jarvisState}</span>
              </span>
            </div>
            <Badge variant="secondary" className="ml-auto">
              <ChatCircleText weight="regular" className="size-3.5" />
              {sessionContext.title}
            </Badge>
          </div>
        </CardHeader>

        <ScrollArea className="min-h-0 flex-1">
          <div className="flex flex-col gap-4 p-4 lg:p-5">
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
            {thinking && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        <div className="border-t border-border p-3 lg:p-4">
          <div className="flex items-center gap-1.5 rounded-xl border border-input bg-background/60 px-1.5 py-1.5 shadow-[inset_0_1px_2px_0_rgb(0_0_0/0.04)] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30 dark:bg-input/20">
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
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
              placeholder="Message J.A.R.V.I.S…"
              rows={1}
              className="max-h-32 min-h-9 flex-1 resize-none border-0 bg-transparent px-1.5 py-2 text-sm leading-5 shadow-none focus-visible:ring-0 dark:bg-transparent"
              aria-label="Message J.A.R.V.I.S"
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
          <p className="mt-2.5 text-center text-[11px] text-muted-foreground">
            Mock responses — no AI provider connected. Enter to send,
            Shift+Enter for a new line.
          </p>
        </div>
      </Card>

      {/* Session context */}
      <aside className="flex flex-col gap-4">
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
