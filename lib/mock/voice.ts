import type { HarveyState } from "@/components/harvey/harvey-types"

export type VoicePhase =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "working"
  | "success"
  | "error"

export type TranscriptLine = {
  id: string
  speaker: "you" | "harvey"
  text: string
  time: string
}

/** State shown on the voice-stage visualizer per phase. */
export const phaseToVisualState: Record<VoicePhase, HarveyState> = {
  idle: "idle",
  listening: "listening",
  thinking: "thinking",
  speaking: "speaking",
  working: "working",
  success: "success",
  error: "error",
}

export const phaseHint: Record<VoicePhase, string> = {
  idle: "Tap the mic to start a voice session.",
  listening: "Listening… speak now.",
  thinking: "H.A.R.V.E.Y is thinking…",
  speaking: "H.A.R.V.E.Y is speaking.",
  working: "H.A.R.V.E.Y is working on it…",
  success: "Done.",
  error: "Something needs your attention.",
}

/** Scripted mock dialogue — the "user" lines are typed out during listening,
 *  Harvey lines during speaking. No microphone, no speech recognition. */
export const mockScript: TranscriptLine[] = [
  {
    id: "v1",
    speaker: "you",
    text: "Hey H.A.R.V.E.Y, what's on my plate this afternoon?",
    time: "14:02",
  },
  {
    id: "v2",
    speaker: "harvey",
    text: "Design sync at 14:00, your engineering session at 16:30, then the focus block I moved to 18:00. Nothing overlaps.",
    time: "14:02",
  },
  {
    id: "v3",
    speaker: "you",
    text: "Perfect. Brief me before the design sync?",
    time: "14:03",
  },
  {
    id: "v4",
    speaker: "harvey",
    text: "Of course — I'll prep a 30-second brief five minutes before, with the decisions from last week's sync.",
    time: "14:03",
  },
  {
    id: "v5",
    speaker: "you",
    text: "Great. Now pull yesterday's engineering notes and line up today's commits.",
    time: "14:04",
  },
  {
    id: "v6",
    speaker: "harvey",
    text: "Working on it — gathering your commits and the session summary now.",
    time: "14:04",
  },
  {
    id: "v7",
    speaker: "harvey",
    text: "All set: three commits lined up and the brief is ready for the sync.",
    time: "14:05",
  },
]

/** Deterministic per-character reveal duration (ms) for mock typing. */
export function revealDurationMs(text: string, msPerChar = 28) {
  return Math.max(400, text.length * msPerChar)
}
