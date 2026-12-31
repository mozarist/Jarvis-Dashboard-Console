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
  extractMemoryFacts,
  streamHarveyChat,
  synthesizeSpeech,
  takeSentences,
  transcribeAudio,
  type ChatMessage,
} from "@/lib/harvey-api"
import {
  MEMORY_CATEGORIES,
  mergeExtracted,
  readMemory,
  writeMemory,
  type MemoryCategory,
} from "@/lib/memory"
import {
  blankSession,
  loadCurrentId,
  loadSessions,
  saveCurrentId,
  saveSessions,
  titleFromMessages,
  type ChatSession,
} from "@/lib/chat-sessions"
import { upcomingSchedule } from "@/lib/mock/home"
import {
  phaseHint,
  phaseToVisualState,
  type TranscriptLine,
  type VoicePhase,
} from "@/lib/mock/voice"
import { currentWorkspaceContext } from "@/lib/workspace-context"
import { cn } from "@/lib/utils"

const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

const AMPS_BARS = 16
const SUPPORTED =
  typeof window !== "undefined" &&
  "mediaDevices" in navigator &&
  typeof window.MediaRecorder !== "undefined"

/**
 * Voice MVP (Module 19): push-to-talk.
 * Start → mic opens → tap mic to record, tap again to send →
 * Groq STT → chat stream (same brain as text) → ElevenLabs TTS per
 * sentence → playback. Amplitudes are live from the mic/playback analysers.
 * No VAD/auto-endpointing yet (Module 20) — the toggle is the endpoint.
 */
export function VoiceStage() {
  const [phase, setPhase] = React.useState<VoicePhase>("idle")
  const [lines, setLines] = React.useState<TranscriptLine[]>([])
  const [muted, setMuted] = React.useState(false)
  const [speakerMuted, setSpeakerMuted] = React.useState(false)
  const [amps, setAmps] = React.useState<number[]>([])
  const [notice, setNotice] = React.useState<string | null>(null)

  const streamRef = React.useRef<MediaStream | null>(null)
  const recorderRef = React.useRef<MediaRecorder | null>(null)
  const chunksRef = React.useRef<Blob[]>([])
  const ctxRef = React.useRef<AudioContext | null>(null)
  const micAnalyserRef = React.useRef<AnalyserNode | null>(null)
  const playAnalyserRef = React.useRef<AnalyserNode | null>(null)
  const gainRef = React.useRef<GainNode | null>(null)
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const abortRef = React.useRef<AbortController | null>(null)
  const sessionActiveRef = React.useRef(false)
  const historyRef = React.useRef<ChatMessage[]>([])
  const lineCounterRef = React.useRef(0)
  const ttsNoticeShownRef = React.useRef(false)

  const scrollRef = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lines, phase])

  const phaseRef = React.useRef<VoicePhase>("idle")
  phaseRef.current = phase

  // ---- live amplitudes (~10fps, whichever analyser is currently hot) ----
  React.useEffect(() => {
    const id = window.setInterval(() => {
      const analyser =
        phaseRef.current === "speaking"
          ? playAnalyserRef.current
          : phaseRef.current === "listening"
            ? micAnalyserRef.current
            : null
      if (!analyser) return
      const data = new Uint8Array(analyser.frequencyBinCount)
      analyser.getByteFrequencyData(data)
      const next: number[] = []
      for (let i = 0; i < AMPS_BARS; i++) {
        const lo = Math.floor((i / AMPS_BARS) * data.length * 0.7)
        const hi = Math.max(
          lo + 1,
          Math.floor(((i + 1) / AMPS_BARS) * data.length * 0.7)
        )
        let sum = 0
        for (let j = lo; j < hi; j++) sum += data[j]
        next.push(Math.min(1, sum / Math.max(1, hi - lo) / 255))
      }
      setAmps(next)
    }, 100)
    return () => window.clearInterval(id)
  }, [])

  React.useEffect(
    () => () => {
      teardownAudio()
    },

    []
  )

  function nowTime() {
    return new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  function nextLineId() {
    lineCounterRef.current += 1
    return `v${lineCounterRef.current}`
  }

  function ensureContext(): AudioContext {
    if (!ctxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      ctxRef.current = new AC()
    }
    if (ctxRef.current.state === "suspended") void ctxRef.current.resume()
    return ctxRef.current
  }

  function ensurePlaybackChain(ctx: AudioContext) {
    if (!audioRef.current) audioRef.current = new Audio()
    if (playAnalyserRef.current) return
    const source = ctx.createMediaElementSource(audioRef.current)
    const gain = ctx.createGain()
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 512
    source.connect(gain)
    gain.connect(analyser)
    analyser.connect(ctx.destination)
    gainRef.current = gain
    playAnalyserRef.current = analyser
  }

  function teardownAudio() {
    abortRef.current?.abort()
    try {
      recorderRef.current?.stop()
    } catch {
      // already stopped
    }
    recorderRef.current = null
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.removeAttribute("src")
    }
    void ctxRef.current?.close().catch(() => undefined)
    ctxRef.current = null
    micAnalyserRef.current = null
    playAnalyserRef.current = null
    gainRef.current = null
    sessionActiveRef.current = false
  }

  /** Appends a finished voice turn to the current chat session (if any),
   *  creating one on first use — voice and text share one brain + history. */
  function persistVoiceTurn(userText: string, assistantText: string) {
    const sessions = loadSessions()
    const currentId = loadCurrentId()
    let session: ChatSession | undefined =
      sessions.find((s) => s.id === currentId) ?? sessions[0]
    if (!session) {
      session = blankSession()
      saveCurrentId(session.id)
    }
    const stamp = nowTime()
    const messages: import("@/lib/mock/assistant").Message[] = [
      ...session.messages,
      {
        id: `m${Date.now()}-u`,
        role: "user",
        content: userText,
        time: stamp,
      },
      {
        id: `m${Date.now()}-a`,
        role: "harvey",
        content: assistantText,
        time: stamp,
      },
    ]
    const updated: ChatSession = {
      ...session,
      messages,
      title: titleFromMessages(messages),
      updatedAt: Date.now(),
    }
    const rest = sessions.filter((s) => s.id !== updated.id)
    const next = [updated, ...rest].sort((a, b) => b.updatedAt - a.updatedAt)
    saveSessions(next)
    saveCurrentId(updated.id)
    historyRef.current = updated.messages
      .filter((m) => m.role === "user" || m.role === "harvey")
      .map((m) => ({
        role: m.role === "harvey" ? ("assistant" as const) : ("user" as const),
        content: m.content,
      }))
  }

  function startRecorder() {
    const stream = streamRef.current
    if (!stream) return
    const candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg;codecs=opus",
      "",
    ]
    const mimeType =
      candidates.find(
        (c) => c === "" || window.MediaRecorder.isTypeSupported(c)
      ) ?? ""
    const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
    chunksRef.current = []
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data)
    }
    rec.onstop = () => {
      void handleRecordingStopped(rec.mimeType)
    }
    recorderRef.current = rec
    rec.start(250)
    setPhase("listening")
  }

  async function startSession() {
    setNotice(null)
    if (!SUPPORTED) {
      setNotice(
        "This browser doesn't expose microphone recording (MediaRecorder). Try a recent Chrome, Edge, Firefox, or Safari."
      )
      setPhase("error")
      return
    }
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setNotice(
        "Microphone access was denied. Allow mic permission for this site, then try again."
      )
      setPhase("error")
      return
    }
    const ctx = ensureContext()
    ensurePlaybackChain(ctx)
    const micSource = ctx.createMediaStreamSource(stream)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 512
    micSource.connect(analyser)
    micAnalyserRef.current = analyser

    streamRef.current = stream
    sessionActiveRef.current = true

    // Seed LLM history from the current chat session (if any) so voice and
    // text share context.
    const sessions = loadSessions()
    const currentId = loadCurrentId()
    const current = sessions.find((s) => s.id === currentId) ?? sessions[0]
    historyRef.current = current
      ? current.messages
          .filter((m) => m.role === "user" || m.role === "harvey")
          .map((m) => ({
            role:
              m.role === "harvey" ? ("assistant" as const) : ("user" as const),
            content: m.content,
          }))
      : []

    startRecorder()
  }

  async function handleRecordingStopped(mimeType: string) {
    if (!sessionActiveRef.current) return
    const blob = new Blob(chunksRef.current, {
      type: mimeType || "audio/webm",
    })
    chunksRef.current = []
    if (blob.size < 1500) {
      // Tapped too quickly / silence — just keep listening.
      startRecorder()
      return
    }

    setPhase("thinking")
    let userText = ""
    try {
      userText = await transcribeAudio(blob)
    } catch (err) {
      console.error("[voice] transcription failed", err)
      setNotice(
        "I couldn't transcribe that. Check HARVEY_STT_* in .env.local (Groq key) and try again."
      )
      setPhase("idle")
      return
    }
    if (!userText.trim()) {
      setNotice(
        "I didn't catch anything — try speaking a bit closer to the mic."
      )
      setPhase("idle")
      return
    }

    const userLine: TranscriptLine = {
      id: nextLineId(),
      speaker: "you",
      text: userText,
      time: nowTime(),
    }
    setLines((prev) => [...prev, userLine])
    await runTurn(userText)
  }

  async function runTurn(userText: string) {
    const history: ChatMessage[] = [
      ...historyRef.current,
      { role: "user", content: userText },
    ]

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    const harveyLineId = nextLineId()
    let fullText = ""
    let shown = false
    let buffer = ""

    // Sentence playback queue (synthesis + playback serialized as one chain).
    let playChain: Promise<void> = Promise.resolve()
    const enqueueSpeak = (sentence: string) => {
      const clean = sentence.trim()
      if (!clean) return
      playChain = playChain.then(async () => {
        if (!sessionActiveRef.current) return
        try {
          const url = await synthesizeSpeech(clean)
          await playUrl(url)
          URL.revokeObjectURL(url)
        } catch (err) {
          console.error("[voice] synthesis failed", err)
          if (!ttsNoticeShownRef.current) {
            ttsNoticeShownRef.current = true
            setNotice(
              "Speech output isn't available right now (check HARVEY_TTS_* in .env.local) — I'll show text only."
            )
          }
        }
      })
    }
    const playUrl = (url: string) =>
      new Promise<void>((resolve) => {
        const audio = audioRef.current
        if (!audio) return resolve()
        const onEnd = () => {
          audio.removeEventListener("ended", onEnd)
          audio.removeEventListener("error", onEnd)
          resolve()
        }
        audio.addEventListener("ended", onEnd)
        audio.addEventListener("error", onEnd)
        audio.src = url
        audio.currentTime = 0
        void audio.play().catch(onEnd)
      })

    try {
      await streamHarveyChat(history, {
        signal: controller.signal,
        // Same workspace snapshot as text chat (Module 24).
        context: currentWorkspaceContext(upcomingSchedule),
        onToken: (delta) => {
          fullText += delta
          buffer += delta
          if (!shown) {
            shown = true
            setPhase("speaking")
            setLines((prev) => [
              ...prev,
              {
                id: harveyLineId,
                speaker: "harvey",
                text: fullText,
                time: nowTime(),
              },
            ])
          } else {
            setLines((prev) =>
              prev.map((l) =>
                l.id === harveyLineId ? { ...l, text: fullText } : l
              )
            )
          }
          const { sentences, rest } = takeSentences(buffer)
          buffer = rest
          for (const s of sentences) enqueueSpeak(s)
        },
      })
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return
      console.error("[voice] chat stream failed", err)
      setNotice(
        "I can't reach my brain right now — the model service might be down."
      )
      setPhase("error")
      window.setTimeout(() => {
        if (sessionActiveRef.current) setPhase("idle")
      }, 1800)
      return
    }

    if (buffer.trim()) enqueueSpeak(buffer)
    if (shown) {
      await playChain
    }
    if (!sessionActiveRef.current) return

    historyRef.current = [...history, { role: "assistant", content: fullText }]
    persistVoiceTurn(userText, fullText)

    // Memory auto-extract — same fire-and-forget path as text chat (Module 26).
    void (async () => {
      try {
        const raw = await extractMemoryFacts(userText, fullText)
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
        const { entries } = mergeExtracted(readMemory(), facts)
        writeMemory(entries)
      } catch {
        // best-effort — voice continues regardless
      }
    })()

    setPhase("success")
    window.setTimeout(() => {
      if (!sessionActiveRef.current || phaseRef.current !== "success") return
      if (muted) {
        setPhase("idle")
      } else {
        startRecorder()
      }
    }, 900)
  }

  function toggleMic() {
    if (phase === "listening") {
      // Push-to-talk: second tap ends the utterance and sends it.
      try {
        recorderRef.current?.stop()
      } catch {
        startRecorder()
      }
      return
    }
    if (phase === "idle" && sessionActiveRef.current) {
      startRecorder()
    }
  }

  function toggleMute() {
    setMuted((prev) => {
      const next = !prev
      streamRef.current?.getTracks().forEach((t) => {
        t.enabled = !next
      })
      if (next && phaseRef.current === "listening") {
        try {
          recorderRef.current?.stop()
        } catch {
          // already stopped
        }
        recorderRef.current = null
        chunksRef.current = []
        setPhase("idle")
      }
      return next
    })
  }

  function toggleSpeaker() {
    setSpeakerMuted((prev) => {
      const next = !prev
      if (gainRef.current) {
        gainRef.current.gain.value = next ? 0 : 1
      }
      if (audioRef.current) audioRef.current.muted = next
      return next
    })
  }

  function endSession() {
    teardownAudio()
    setPhase("idle")
    setAmps([])
    historyRef.current = []
  }

  const active = phase !== "idle" || sessionActiveRef.current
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
          amplitudes={amps.length > 0 ? amps : undefined}
          className="rounded-none border-0"
        />
      </Card>

      <p
        className="text-center text-sm text-muted-foreground"
        aria-live="polite"
      >
        {notice ?? phaseHint[phase]}
      </p>

      <Card size="sm" className={tactileCard}>
        <CardContent className="flex flex-col gap-3">
          <div
            ref={scrollRef}
            className="flex max-h-56 flex-col gap-3 overflow-y-auto pr-1"
            aria-label="Live transcript"
          >
            {lines.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                {SUPPORTED
                  ? "Your conversation will appear here. Press Start, speak, then tap the mic again to send."
                  : "Microphone recording isn't available in this browser."}
              </p>
            ) : (
              lines.map((line) => (
                <div
                  key={line.id}
                  className={cn(
                    "flex",
                    line.speaker === "you" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap",
                      line.speaker === "you"
                        ? "rounded-br-sm bg-primary text-primary-foreground"
                        : "rounded-tl-sm border border-border bg-card"
                    )}
                  >
                    <span className="mb-0.5 block text-[11px] font-medium opacity-70">
                      {line.speaker === "you" ? "You" : "H.A.R.V.E.Y"} ·{" "}
                      {line.time}
                    </span>
                    {line.text}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-center gap-3 pb-2">
        <Button
          variant="outline"
          size="icon-lg"
          onClick={toggleMute}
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
          <>
            <Button
              size="lg"
              onClick={toggleMic}
              disabled={phase === "thinking" || phase === "speaking"}
              aria-pressed={phase === "listening"}
              className={cn(
                "rounded-full shadow-[inset_0_1px_0_0_rgb(255_255_255/0.2)] active:translate-y-px",
                phase === "listening" &&
                  "text-destructive-foreground animate-pulse bg-destructive hover:bg-destructive/90"
              )}
            >
              <Microphone weight="regular" />
              {phase === "listening" ? "Tap to send" : "Tap to talk"}
            </Button>
            <Button
              variant="destructive"
              size="lg"
              onClick={endSession}
              className="rounded-full shadow-[inset_0_1px_0_0_rgb(255_255_255/0.2)] active:translate-y-px"
            >
              <Phone weight="regular" className="rotate-135" />
              End session
            </Button>
          </>
        ) : (
          <Button
            size="lg"
            onClick={() => void startSession()}
            disabled={!SUPPORTED}
            className="rounded-full shadow-[inset_0_1px_0_0_rgb(255_255_255/0.2)] active:translate-y-px"
          >
            <Microphone weight="regular" />
            Start voice session
          </Button>
        )}

        <Button
          variant="outline"
          size="icon-lg"
          onClick={toggleSpeaker}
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
        Voice turns are saved to your current chat.{" "}
        <Link href="/assistant" className="underline underline-offset-2">
          Back to Assistant
        </Link>
      </p>
    </div>
  )
}
