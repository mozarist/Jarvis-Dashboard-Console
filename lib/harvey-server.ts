import { buildCharacterPrompt } from "@/lib/character"

/**
 * Server-only Harvey brain config. Everything here reads env — API keys
 * never reach the browser. Import ONLY from route handlers (`/api/*`);
 * client code talks to those routes, never here.
 */

export type LlmConfig = {
  baseUrl: string
  apiKey: string
  defaultModel: string
  allowedModels: string[]
}

function parseList(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
}

export type SttConfig = {
  baseUrl: string
  apiKey: string
  model: string
}

/** Speech-to-text config (OpenAI-audio-compatible). Default: Groq Whisper.
 *  Point `HARVEY_STT_BASE_URL` at a faster-whisper server later — no code
 *  change needed, UI never knows the difference. */
export function getSttConfig(): SttConfig | null {
  const baseUrl = process.env.HARVEY_STT_BASE_URL?.trim()
  const apiKey = process.env.HARVEY_STT_API_KEY?.trim()
  const model = process.env.HARVEY_STT_MODEL?.trim()
  if (!baseUrl || !apiKey || !model) return null
  return { baseUrl: baseUrl.replace(/\/$/, ""), apiKey, model }
}

export type TtsConfig = {
  /** ElevenLabs-style REST base (…/v1). Used as `${baseUrl}/text-to-speech/…`. */
  baseUrl: string
  apiKey: string
  voiceId: string
  modelId: string
}

/** Text-to-speech config (ElevenLabs). Key + voice stay server-only. */
export function getTtsConfig(): TtsConfig | null {
  const baseUrl = process.env.HARVEY_TTS_BASE_URL?.trim()
  const apiKey = process.env.HARVEY_TTS_API_KEY?.trim()
  const voiceId = process.env.HARVEY_TTS_VOICE_ID?.trim()
  const modelId = process.env.HARVEY_TTS_MODEL_ID?.trim()
  if (!baseUrl || !apiKey || !voiceId || !modelId) return null
  return { baseUrl: baseUrl.replace(/\/$/, ""), apiKey, voiceId, modelId }
}

export function getLlmConfig(): LlmConfig | null {
  const baseUrl = process.env.HARVEY_LLM_BASE_URL?.trim()
  const apiKey = process.env.HARVEY_LLM_API_KEY?.trim() ?? ""
  const defaultModel = process.env.HARVEY_LLM_MODEL?.trim()
  // Key optional: loopback OpenJarvis needs none; cloud providers still
  // require it upstream and will 401 without one (surfaced as a 502).
  if (!baseUrl || !defaultModel) return null

  const allowed = parseList(process.env.HARVEY_LLM_MODELS)
  return {
    baseUrl: baseUrl.replace(/\/$/, ""),
    apiKey,
    defaultModel,
    // Env allowlist wins; otherwise only the default is offered.
    allowedModels: allowed.length > 0 ? allowed : [defaultModel],
  }
}

/** Builds the system prompt — the canonical character spec lives in
 *  `lib/character.ts` (root HARVEY.md mirrors it). Text prompt only (voice
 *  reuses the same build via /api/chat). */
export function buildSystemPrompt(): string {
  return buildCharacterPrompt(
    process.env.HARVEY_USER_NAME?.trim() || "the user"
  )
}
