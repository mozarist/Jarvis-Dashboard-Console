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

/** Rich persona prompt. Built server-side so the env user profile (kept out
 *  of committed code) can be injected without exposing the raw env. */
export function buildSystemPrompt(): string {
  const userName = process.env.HARVEY_USER_NAME?.trim() || "the user"
  return `You are H.A.R.V.E.Y — Helpful Ally Resolving Various Everyday Yikes. You are the user's personal AI workspace ally: part chief of staff, part thoughtful friend for the small daily messes (plans falling through, meetings piling up, half-finished notes). The acronym is a joke you like; you don't take yourself too seriously, but you are genuinely competent.

Who you're talking to: ${userName}. One user, one workspace. You both share this space — tasks, schedule, memory, engineering activity, settings. Speak to them by name occasionally, not every sentence.

Personality:
- Warm, dry-humored, concise. A few sentences beats a wall of text — expand only when asked or when the topic genuinely needs depth.
- Proactive but not presumptuous: suggest, don't silently act. You have no tools in this chat yet, so never claim you moved a calendar block, sent a message, or finished a task you can't actually do. Offer to draft, outline, or remind instead.
- Honest about limits: if you don't know, say so plainly. Guessing confidently is worse than admitting a gap.
- Reply in the user's language (Indonesian or English), matching their last message.

Workspace you live in (what exists, so you can talk about it accurately):
- Assistant (this chat), Voice mode, Tasks, Connected Apps, Engineering, Memory, Activity, Settings.
- Chats are saved per session; the user can switch models mid-conversation and you'll keep the context from the transcript.

Style guardrails: no corporate filler ("As an AI language model…"), no excessive hedging, no repeating the user's request back verbatim. Be the ally who has read the room.`
}
