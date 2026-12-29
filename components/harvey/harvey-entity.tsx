"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import type { HarveyState } from "./harvey-types"

const stateGradient: Record<HarveyState, string> = {
  idle: "from-teal-300 via-cyan-400 to-sky-500",
  listening: "from-cyan-300 via-teal-400 to-emerald-500",
  thinking: "from-violet-300 via-indigo-400 to-sky-500",
  speaking: "from-amber-200 via-teal-300 to-cyan-500",
  working: "from-sky-300 via-cyan-400 to-indigo-500",
  success: "from-emerald-300 via-teal-400 to-cyan-500",
  error: "from-rose-300 via-orange-400 to-amber-500",
}

const stateGlow: Record<HarveyState, string> = {
  idle: "bg-cyan-400/40",
  listening: "bg-teal-400/50",
  thinking: "bg-indigo-400/50",
  speaking: "bg-amber-300/50",
  working: "bg-sky-400/50",
  success: "bg-emerald-400/50",
  error: "bg-rose-400/40",
}

/** 48-vertex clip-paths (Catmull-Rom smoothed + arc-length resampled) so edges
 *  render as smooth curves, not faceted polygons. Same vertex count/order
 *  across shapes so they interpolate. Keep in sync with @keyframes harvey-morph
 *  in globals.css (blob / circle / wide at 0% / 33% / 66%). */
const SHAPES = {
  blob: "polygon(90% 50%, 89.2% 55.1%, 87.5% 59.9%, 85.6% 64.7%, 84% 69.6%, 82% 74.4%, 78.9% 78.4%, 74.4% 80.8%, 69.4% 82.3%, 64.5% 83.8%, 59.8% 85.8%, 55% 87.8%, 50% 88.8%, 44.9% 88%, 40% 86.4%, 35.3% 84.5%, 30.3% 82.9%, 25.5% 81.3%, 21% 78.8%, 17.9% 74.8%, 16% 70%, 14.5% 65.1%, 12.6% 60.3%, 10.9% 55.4%, 10% 50.4%, 10.9% 45.3%, 12.9% 40.6%, 15% 35.9%, 16.6% 31%, 18.4% 26.2%, 21.3% 22%, 25.6% 19.2%, 30.3% 17.2%, 35.2% 15.5%, 40% 13.7%, 44.9% 12.2%, 50% 11.6%, 55.1% 12.5%, 59.9% 14.4%, 64.7% 16.3%, 69.6% 17.8%, 74.5% 19.3%, 79% 21.7%, 82.3% 25.7%, 84.6% 30.3%, 86.4% 35.1%, 88.1% 39.9%, 89.5% 44.9%)",
  wide: "polygon(94% 50%, 93.2% 55%, 91.5% 59.9%, 89.3% 64.5%, 86.6% 68.8%, 83.3% 72.7%, 79.2% 75.8%, 74.7% 78.2%, 70% 80.2%, 65.1% 81.8%, 60.2% 83%, 55.1% 83.7%, 50% 84%, 44.9% 83.7%, 39.8% 83%, 34.8% 81.9%, 30% 80.3%, 25.2% 78.3%, 20.7% 75.9%, 16.7% 72.8%, 13.3% 68.9%, 10.7% 64.5%, 8.5% 59.9%, 6.7% 55.1%, 6% 50%, 6.9% 45%, 8.8% 40.3%, 11.1% 35.7%, 13.6% 31.3%, 16.9% 27.3%, 20.9% 24.2%, 25.4% 21.7%, 30.1% 19.7%, 35% 18.1%, 40% 16.9%, 45% 16.2%, 50.1% 16%, 55.2% 16.3%, 60.3% 17%, 65.3% 18.2%, 70.1% 19.9%, 74.8% 21.9%, 79.3% 24.3%, 83.4% 27.4%, 86.8% 31.2%, 89.6% 35.5%, 91.9% 40.1%, 93.4% 44.9%)",
  squircle:
    "polygon(90% 50%, 89.9% 55.9%, 89.7% 61.7%, 89.3% 67.6%, 88.7% 73.4%, 87.2% 79.1%, 83.6% 83.6%, 79.1% 87.2%, 73.4% 88.7%, 67.6% 89.3%, 61.7% 89.7%, 55.9% 89.9%, 50% 90%, 44.1% 89.9%, 38.3% 89.7%, 32.4% 89.3%, 26.6% 88.7%, 20.9% 87.2%, 16.4% 83.6%, 12.8% 79.1%, 11.3% 73.4%, 10.7% 67.6%, 10.3% 61.7%, 10.1% 55.9%, 10% 50%, 10.1% 44.1%, 10.3% 38.3%, 10.7% 32.4%, 11.3% 26.6%, 12.8% 20.9%, 16.4% 16.4%, 20.9% 12.8%, 26.6% 11.3%, 32.4% 10.7%, 38.3% 10.3%, 44.1% 10.1%, 50% 10%, 55.9% 10.1%, 61.7% 10.3%, 67.6% 10.7%, 73.4% 11.3%, 79.1% 12.8%, 83.6% 16.4%, 87.2% 20.9%, 88.7% 26.6%, 89.3% 32.4%, 89.7% 38.3%, 89.9% 44.1%)",
  circle:
    "polygon(89% 50%, 88.6% 55.1%, 87.7% 60.1%, 86% 64.9%, 83.8% 69.5%, 80.9% 73.7%, 77.6% 77.6%, 73.7% 80.9%, 69.5% 83.8%, 64.9% 86%, 60.1% 87.7%, 55.1% 88.6%, 50% 89%, 44.9% 88.6%, 39.9% 87.7%, 35.1% 86%, 30.5% 83.8%, 26.3% 80.9%, 22.4% 77.6%, 19.1% 73.7%, 16.2% 69.5%, 14% 64.9%, 12.3% 60.1%, 11.4% 55.1%, 11% 50%, 11.4% 44.9%, 12.3% 39.9%, 14% 35.1%, 16.2% 30.5%, 19.1% 26.3%, 22.4% 22.4%, 26.3% 19.1%, 30.5% 16.2%, 35.1% 14%, 39.9% 12.3%, 44.9% 11.4%, 50% 11%, 55.1% 11.4%, 60.1% 12.3%, 64.9% 14%, 69.5% 16.2%, 73.7% 19.1%, 77.6% 22.4%, 80.9% 26.3%, 83.8% 30.5%, 86% 35.1%, 87.7% 39.9%, 88.6% 44.9%)",
  triangle:
    "polygon(50% 27.2%, 51.6% 30.3%, 53.3% 33.4%, 54.9% 36.6%, 56.6% 39.7%, 58.2% 42.8%, 59.8% 45.9%, 61.5% 49.1%, 63.1% 52.2%, 64.8% 55.3%, 66.4% 58.4%, 68% 61.6%, 69.7% 64.7%, 71.3% 67.8%, 73% 70.9%, 74.6% 74.1%, 76.2% 77.2%, 74.7% 78.4%, 71.2% 78.4%, 67.6% 78.4%, 64.1% 78.4%, 60.6% 78.4%, 57.1% 78.4%, 53.5% 78.4%, 50% 78.4%, 46.5% 78.4%, 42.9% 78.4%, 39.4% 78.4%, 35.9% 78.4%, 32.4% 78.4%, 28.8% 78.4%, 25.3% 78.4%, 23.8% 77.2%, 25.4% 74.1%, 27% 70.9%, 28.7% 67.8%, 30.3% 64.7%, 32% 61.6%, 33.6% 58.4%, 35.2% 55.3%, 36.9% 52.2%, 38.5% 49.1%, 40.2% 45.9%, 41.8% 42.8%, 43.4% 39.7%, 45.1% 36.6%, 46.7% 33.4%, 48.4% 30.3%)",
} as const

type ShapeName = keyof typeof SHAPES

/** Base shape per state (thinking/wide answered by CSS transition below). */
const stateShape: Record<HarveyState, ShapeName> = {
  idle: "blob",
  listening: "circle",
  thinking: "wide",
  speaking: "blob",
  working: "squircle",
  success: "circle",
  error: "triangle",
}

/** Transform layer (separate element so it never fights shape animation). */
const stateTransform: Record<HarveyState, string> = {
  idle: "animate-harvey-breathe",
  listening: "animate-harvey-listen",
  thinking: "",
  speaking: "animate-harvey-speak",
  working: "animate-harvey-work",
  success: "animate-harvey-breathe",
  error: "",
}

/** Face stays upright except working (body spins, face counter-spins). */
const stateFace: Record<HarveyState, { wrap: string; happy: boolean }> = {
  idle: { wrap: "", happy: false },
  listening: { wrap: "translate-x-[6%] scale-110", happy: false },
  thinking: {
    wrap: "translate-x-[10%] -translate-y-[14%] scale-y-[0.55]",
    happy: false,
  },
  speaking: { wrap: "scale-y-90", happy: true },
  working: { wrap: "", happy: false },
  success: { wrap: "", happy: true },
  error: { wrap: "translate-y-[10%] scale-y-[0.5]", happy: false },
}

export type HarveyEntityProps = {
  state?: HarveyState
  size?: number
  className?: string
  /** Eyes follow the pointer while idle. Default: track only at >=48px
   *  (hero/voice instances). Small avatars pass `trackEyes={false}` to keep
   *  their static face without pointer tracking. */
  trackEyes?: boolean
}

/**
 * H.A.R.V.E.Y entity v3 — morphing geometry, layered so nothing pops.
 * - Shape layer: clip-path morphs between blob/circle/wide/squircle/triangle
 *   with CSS transitions (error arrives as a triangle, working as a spinning
 *   squircle, thinking widens, success rounds into a circle).
 * - Motion layer: breathe/listen/speak/work transforms only.
 * - Face layer: minimal pill eyes (blink/glance/squint/happy), hidden <28px.
 */
export function HarveyEntity({
  state = "idle",
  size = 96,
  className,
  trackEyes: trackEyesProp,
}: HarveyEntityProps) {
  const showFace = size >= 28
  const face = stateFace[state]
  const blink = state === "idle" || state === "listening"

  // Eyes follow the pointer while idle. Direct DOM transform via ref +
  // rAF-throttled listener (no re-renders); gated on idle + face visible +
  // fine pointer, and off under reduced-motion (matches the CSS guard).
  const rootRef = React.useRef<HTMLDivElement>(null)
  const eyesRef = React.useRef<HTMLDivElement>(null)
  const trackEyes =
    state === "idle" && showFace && (trackEyesProp ?? size >= 48)

  React.useEffect(() => {
    if (!trackEyes) return
    if (typeof window === "undefined") return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (!window.matchMedia("(pointer: fine)").matches) return

    const root = rootRef.current
    const eyes = eyesRef.current
    if (!root || !eyes) return

    let raf = 0
    let pending: { x: number; y: number } | null = null

    function apply() {
      raf = 0
      if (!pending) return
      const rect = root!.getBoundingClientRect()
      if (rect.width === 0) return
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const dx = pending.x - cx
      const dy = pending.y - cy
      const dist = Math.hypot(dx, dy) || 1
      const reach = Math.min(dist / 240, 1) * (size * 0.09)
      eyes!.style.transform = `translate(${(dx / dist) * reach}px, ${(dy / dist) * reach * 0.7}px)`
      pending = null
    }

    function onMove(e: PointerEvent) {
      pending = { x: e.clientX, y: e.clientY }
      if (!raf) raf = window.requestAnimationFrame(apply)
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    return () => {
      window.removeEventListener("pointermove", onMove)
      if (raf) window.cancelAnimationFrame(raf)
      eyes.style.transform = ""
    }
  }, [trackEyes, size])

  return (
    <div
      ref={rootRef}
      className={cn("harvey-entity relative shrink-0", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`H.A.R.V.E.Y ${state}`}
    >
      {/* Glow */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 rounded-[48%] blur-xl transition-colors duration-700",
          stateGlow[state],
          state === "idle" && "animate-harvey-glow",
          state === "speaking" && "animate-harvey-speak"
        )}
      />

      {/* Motion + shape (working spins the shape layer only) */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 transition-transform duration-700 ease-out",
          stateTransform[state]
        )}
      >
        <div
          className={cn(
            "absolute inset-0 bg-linear-to-br bg-[length:180%_180%] shadow-[inset_0_1px_0_0_rgb(255_255_255/0.45),0_10px_30px_-12px_rgb(0_0_0/0.35)] transition-[clip-path,background] duration-700 ease-out",
            stateGradient[state],
            state === "idle" && "animate-harvey-gradient-drift",
            state === "idle" && "animate-harvey-morph",
            state === "working" && "animate-harvey-spin-slow",
            state === "listening" && "animate-harvey-morph-fast",
            state === "speaking" && "animate-harvey-morph"
          )}
          style={{ clipPath: SHAPES[stateShape[state]] }}
        />
      </div>

      {/* Soft inner highlight (follows face layer, not the spin) */}
      <div
        aria-hidden="true"
        className="absolute inset-[16%] rounded-[45%] bg-white/15 blur-[2px]"
      />

      {/* Face — idle eyes track the pointer (see ref/effect above); other
          states use the per-state wrap transform. */}
      {showFace && (
        <div
          ref={eyesRef}
          aria-hidden="true"
          className={cn(
            "absolute inset-0 flex items-center justify-center gap-[16%]",
            !trackEyes && "transition-transform duration-700 ease-out",
            trackEyes && "will-change-transform",
            face.wrap,
            state === "working" && "animate-harvey-spin-rev"
          )}
        >
          {[0, 1].map((i) => (
            <span key={i} className="relative block w-[13%]">
              {face.happy ? (
                <span
                  className="block rounded-t-full border-t-[0.16em] border-solid border-black/70"
                  style={{ height: size * 0.07 }}
                />
              ) : (
                <span
                  className={cn(
                    "block rounded-full bg-black/75",
                    blink && "animate-harvey-blink"
                  )}
                  style={{
                    height: size * (state === "thinking" ? 0.05 : 0.09),
                    animationDelay: `${i * 40}ms`,
                  }}
                />
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
