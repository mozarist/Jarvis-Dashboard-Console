"use client"

import * as React from "react"
import Link from "next/link"
import {
  Microphone,
  MicrophoneSlash,
  Phone,
  SpeakerHigh,
  SpeakerSlash,
} from "@phosphor-icons/react"

import { HarveyVisualizer } from "@/components/harvey/harvey-visualizer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  mockScript,
  phaseHint,
  phaseToVisualState,
  revealDurationMs,
  type TranscriptLine,
  type VoicePhase,
} from "@/lib/mock/voice"
import { cn } from "@/lib/utils"

const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

type Reveal = { line: TranscriptLine; chars: number }

export function VoiceStage() {
  const [phase, setPhase] = React.useState<VoicePhase>("idle")
  const [reveals, setReveals] = React.useState<Reveal[]>([])
  const [muted, setMuted] = React.useState(false)
  const [speakerMuted, setSpeakerMuted] = React.useState(false)
  const timersRef = React.useRef<number[]>([])

  const clearTimers = React.useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t))
    timersRef.current = []
  }, [])

  React.useEffect(() => clearTimers, [clearTimers])

  const scrollRef = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [reveals, phase])

  /** Types a line out char-by-char, then calls done(). */
  function speakLine(line: TranscriptLine, done: () => void) {
    setReveals((prev) => [...prev, { line, chars: 0 }])
    const step = 24
    const total = revealDurationMs(line.text)
    const ticks = Math.ceil(total / step)
    for (let i = 1; i <= ticks; i++) {
      const at = i * step
      const id = window.setTimeout(() => {
        setReveals((prev) =>
          prev.map((r) =>
            r.line.id === line.id
              ? {
                  ...r,
                  chars: Math.min(
                    line.text.length,
                    Math.round((at / total) * line.text.length)
                  ),
                }
              : r
          )
        )
        if (i === ticks) done()
      }, at)
      timersRef.current.push(id)
    }
  }

  /** Schedules a phase beat (working/success/error showcase). */
  function beat(phase: VoicePhase, delay: number) {
    const id = window.setTimeout(() => setPhase(phase), delay)
    timersRef.current.push(id)
  }

  function playScript() {
    clearTimers()
    setReveals([])
    setMuted(false)

    // Full state tour: listening → thinking → speaking → working (spin) →
    // success (circle) → error (triangle alert) → idle. v6's "working on it"
    // line is spoken in the working state so the geometry is visible.
    const linePhase: Record<string, VoicePhase> = {
      v6: "working",
    }

    let at = 0
    mockScript.forEach((line) => {
      const isUser = line.speaker === "you"
      const startDelay = at
      const id = window.setTimeout(() => {
        setPhase(linePhase[line.id] ?? (isUser ? "listening" : "speaking"))
        speakLine(line, () => {
          if (line.id === "v6") {
            beat("success", 500)
          } else if (line.id === "v7") {
            beat("error", 500)
            beat("idle", 2800)
          } else {
            setPhase("thinking")
          }
        })
      }, startDelay)
      timersRef.current.push(id)
      at += revealDurationMs(line.text) + 700
      // Leave room after v6 for its success beat before v7 starts.
      if (line.id === "v6") at += 500
      // Leave room after v7 for the error → idle outro.
      if (line.id === "v7") at += 2300
    })

    const endId = window.setTimeout(() => setPhase("idle"), at + 400)
    timersRef.current.push(endId)
  }

  function stopSession() {
    clearTimers()
    setPhase("idle")
    setReveals((prev) => prev.map((r) => ({ ...r, chars: r.line.text.length })))
  }

  const active = phase !== "idle"
  const visualState = phaseToVisualState[phase]

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4">
      <div className="flex flex-col items-center gap-1 text-center">
        <h1 className="font-heading text-xl font-semibold tracking-tight">
          Voice with H.A.R.V.E.Y
        </h1>
        <p className="text-sm text-muted-foreground">
          Helpful Ally Resolving Various Everyday Yikes
        </p>
      </div>

      <Card className={cn(tactileCard, "overflow-hidden p-0")}>
        <HarveyVisualizer
          state={visualState}
          mode="voice-stage"
          bars={36}
          className="rounded-none border-0"
        />
      </Card>

      <p
        className="text-center text-sm text-muted-foreground"
        aria-live="polite"
      >
        {phaseHint[phase]}
      </p>

      {/* Mock live transcript */}
      <Card size="sm" className={tactileCard}>
        <CardContent className="flex flex-col gap-3">
          <div
            ref={scrollRef}
            className="flex max-h-56 flex-col gap-3 overflow-y-auto pr-1"
            aria-label="Live transcript"
          >
            {reveals.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Transcript will appear here during the session.
              </p>
            ) : (
              reveals.map(({ line, chars }) => (
                <div
                  key={line.id}
                  className={cn(
                    "flex",
                    line.speaker === "you" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
                      line.speaker === "you"
                        ? "rounded-br-sm bg-primary text-primary-foreground"
                        : "rounded-tl-sm border border-border bg-card"
                    )}
                  >
                    <span className="mb-0.5 block text-[11px] font-medium opacity-70">
                      {line.speaker === "you" ? "You" : "H.A.R.V.E.Y"} ·{" "}
                      {line.time}
                    </span>
                    {line.text.slice(0, chars)}
                    {chars < line.text.length && (
                      <span className="ml-0.5 inline-block h-3.5 w-px animate-pulse bg-current align-middle" />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Voice controls — all local mock behavior, no audio APIs. */}
      <div className="flex items-center justify-center gap-3 pb-2">
        <Button
          variant="outline"
          size="icon-lg"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? "Unmute microphone" : "Mute microphone"}
          aria-pressed={muted}
          className={cn(
            "rounded-full",
            muted && "border-destructive/40 text-destructive"
          )}
        >
          {muted ? (
            <MicrophoneSlash weight="regular" />
          ) : (
            <Microphone weight="regular" />
          )}
        </Button>

        {active ? (
          <Button
            variant="destructive"
            size="lg"
            onClick={stopSession}
            className="rounded-full shadow-[inset_0_1px_0_0_rgb(255_255_255/0.2)] active:translate-y-px"
          >
            <Phone weight="regular" className="rotate-135" />
            End session
          </Button>
        ) : (
          <Button
            size="lg"
            onClick={playScript}
            className="rounded-full shadow-[inset_0_1px_0_0_rgb(255_255_255/0.2)] active:translate-y-px"
          >
            <Microphone weight="regular" />
            Start voice session
          </Button>
        )}

        <Button
          variant="outline"
          size="icon-lg"
          onClick={() => setSpeakerMuted((m) => !m)}
          aria-label={speakerMuted ? "Unmute speaker" : "Mute speaker"}
          aria-pressed={speakerMuted}
          className={cn(
            "rounded-full",
            speakerMuted && "border-destructive/40 text-destructive"
          )}
        >
          {speakerMuted ? (
            <SpeakerSlash weight="regular" />
          ) : (
            <SpeakerHigh weight="regular" />
          )}
        </Button>
      </div>

      <p className="pb-4 text-center text-[11px] text-muted-foreground">
        Voice sessions are transcribed live as you speak.{" "}
        <Link href="/assistant" className="underline underline-offset-2">
          Back to Assistant
        </Link>
      </p>
    </div>
  )
}
