"use client"

import { cn } from "@/lib/utils"
import type { JarvisState } from "./jarvis-types"

const stateAnimation: Record<JarvisState, string> = {
  idle: "animate-jarvis-breathe",
  listening: "animate-jarvis-listen",
  thinking: "animate-jarvis-think",
  speaking: "animate-jarvis-speak",
  working: "animate-jarvis-work",
  success: "animate-jarvis-breathe",
  error: "",
}

const stateGradient: Record<JarvisState, string> = {
  idle: "from-teal-300 via-cyan-400 to-sky-500",
  listening: "from-cyan-300 via-teal-400 to-emerald-500",
  thinking: "from-violet-300 via-indigo-400 to-sky-500",
  speaking: "from-amber-200 via-teal-300 to-cyan-500",
  working: "from-sky-300 via-cyan-400 to-indigo-500",
  success: "from-emerald-300 via-teal-400 to-cyan-500",
  error: "from-rose-300 via-orange-400 to-amber-500",
}

const stateGlow: Record<JarvisState, string> = {
  idle: "bg-cyan-400/40",
  listening: "bg-teal-400/50",
  thinking: "bg-indigo-400/50",
  speaking: "bg-amber-300/50",
  working: "bg-sky-400/50",
  success: "bg-emerald-400/50",
  error: "bg-rose-400/40",
}

export type JarvisEntityProps = {
  state?: JarvisState
  size?: number
  className?: string
}

/**
 * Abstract rounded-square Jarvis silhouette.
 * Same shape across all states; state changes motion + gradient + glow only.
 */
export function JarvisEntity({
  state = "idle",
  size = 96,
  className,
}: JarvisEntityProps) {
  return (
    <div
      className={cn("jarvis-entity relative shrink-0", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`J.A.R.V.I.S ${state}`}
    >
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 rounded-[38%] blur-xl transition-colors duration-700",
          stateGlow[state],
          state === "idle" && "animate-jarvis-glow",
          state === "speaking" && "animate-jarvis-speak"
        )}
      />
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 bg-linear-to-br shadow-[inset_0_1px_0_0_rgb(255_255_255/0.45),0_10px_30px_-12px_rgb(0_0_0/0.35)] transition-[background] duration-700",
          stateGradient[state],
          stateAnimation[state]
        )}
      />
      <div
        aria-hidden="true"
        className="absolute inset-[18%] rounded-[45%] bg-white/20 blur-[2px]"
      />
    </div>
  )
}
