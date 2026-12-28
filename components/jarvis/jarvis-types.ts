export type JarvisState =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "working"
  | "success"
  | "error"

export type JarvisVisualizerMode = "ambient" | "voice-stage"

export const jarvisStates: JarvisState[] = [
  "idle",
  "listening",
  "thinking",
  "speaking",
  "working",
  "success",
  "error",
]

/** Deterministic mock amplitudes (0..1) per state — no mic access, no Web Audio.
 *  One array is reused across bars with a phase offset, so bars stay deterministic.
 *  Future Web Audio integration can pass real `amplitudes` via JarvisVisualizer props. */
export const mockAmplitudes: Record<Exclude<JarvisState, "success" | "error">, number[]> = {
  idle: [0.18, 0.22],
  listening: [0.4, 0.65, 0.9, 0.55, 0.8, 0.45, 0.7],
  thinking: [0.3, 0.45, 0.35, 0.5, 0.4],
  speaking: [0.55, 0.85, 1, 0.7, 0.95, 0.6, 0.8, 0.5],
  working: [0.25, 0.4, 0.3, 0.45, 0.35, 0.5],
}
