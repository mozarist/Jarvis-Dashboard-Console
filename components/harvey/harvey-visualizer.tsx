"use client"

import { cn } from "@/lib/utils"
import { HarveyEntity } from "./harvey-entity"
import {
  mockAmplitudes,
  type HarveyState,
  type HarveyVisualizerMode,
} from "./harvey-types"

const stateGradientText: Record<
  Exclude<HarveyState, "success" | "error">,
  string
> = {
  idle: "from-teal-300 via-cyan-400 to-sky-500",
  listening: "from-cyan-300 via-teal-400 to-emerald-500",
  thinking: "from-violet-300 via-indigo-400 to-sky-500",
  speaking: "from-amber-200 via-teal-300 to-cyan-500",
  working: "from-sky-300 via-cyan-400 to-indigo-500",
}

export type HarveyVisualizerProps = {
  state?: HarveyState
  mode?: HarveyVisualizerMode
  /** Bar count (layout only; amplitudes cycle through the mock pattern). */
  bars?: number
  /** Future Web Audio hook: real amplitudes override the deterministic mock. */
  amplitudes?: number[]
  showEntity?: boolean
  className?: string
}

function barHeight(amplitudes: number[], index: number) {
  const value = amplitudes[index % amplitudes.length] ?? 0.3
  return Math.max(8, Math.round(value * 100))
}

/**
 * Hybrid visualizer: ambient gradient field + waveform bars.
 * - `ambient`: subtle background layer behind the entity (Home / Assistant).
 * - `voice-stage`: large expressive stage (Module 5 voice mode).
 * Deterministic mock amplitudes only — no microphone, no audio processing.
 */
export function HarveyVisualizer({
  state = "idle",
  mode = "ambient",
  bars = mode === "voice-stage" ? 32 : 24,
  amplitudes,
  showEntity = true,
  className,
}: HarveyVisualizerProps) {
  const visualState: Exclude<HarveyState, "success" | "error"> =
    state === "success" || state === "error" ? "idle" : state
  const pattern = amplitudes ?? mockAmplitudes[visualState]
  const isStage = mode === "voice-stage"
  const flowing = visualState === "thinking" || visualState === "working"

  return (
    <div
      className={cn(
        "harvey-visualizer relative flex items-center justify-center overflow-hidden",
        isStage ? "min-h-[320px] rounded-3xl" : "min-h-40 rounded-2xl",
        className
      )}
      aria-hidden="true"
    >
      {/* Gradient field */}
      <div
        className={cn(
          "absolute inset-0 bg-linear-to-br opacity-70 dark:opacity-50",
          stateGradientText[visualState],
          flowing && "animate-harvey-flow bg-[length:200%_auto]",
          isStage && "opacity-90 dark:opacity-70"
        )}
      />
      <div className="absolute inset-0 bg-linear-to-t from-background/70 via-transparent to-background/30" />
      <div className="absolute inset-0 bg-background/45 backdrop-blur-[1px]" />

      {/* Waveform bars */}
      <div
        className={cn(
          "absolute inset-x-6 flex items-center justify-center",
          isStage ? "top-[62%] gap-1.5" : "top-[58%] gap-1"
        )}
      >
        {Array.from({ length: bars }, (_, i) => (
          <span
            key={i}
            className={cn(
              "origin-center rounded-full bg-current",
              visualState === "listening" || visualState === "speaking"
                ? "animate-harvey-wave"
                : flowing
                  ? "animate-harvey-wave-slow"
                  : "",
              isStage ? "w-1.5" : "w-1",
              visualState === "speaking" ? "text-amber-400" : "text-teal-500"
            )}
            style={{
              height: `${barHeight(pattern, i)}%`,
              maxHeight: isStage ? 120 : 56,
              minHeight: isStage ? 10 : 6,
              animationDelay: `${(i % 8) * 90}ms`,
              opacity: 0.55 + ((i * 7) % 5) * 0.09,
            }}
          />
        ))}
      </div>

      {/* Entity (ambient: halo behind; voice-stage: central) */}
      {showEntity && (
        <HarveyEntity
          state={state}
          size={isStage ? 176 : 96}
          className="relative z-10"
        />
      )}
    </div>
  )
}
