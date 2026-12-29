/**
 * Harvey brain client — talks to OUR proxy (`/api/chat`), never to a provider
 * directly. Provider base URL + API key stay server-only in env (`HARVEY_LLM_*`).
 * The wire format mirrors OpenAI chat completions, so swapping ZenModule /
 * OpenRouter / a local OpenJarvis server is an env change only.
 */

export type ChatMessage = { role: "user" | "assistant"; content: string }

/** NOTE: the system prompt lives server-side (`lib/harvey-server.ts`) so the
 *  user profile from env can be injected without exposing env to clients. */

export type ModelsResponse = { default: string; models: string[] }

/** Fetches the selectable brain models (server allowlist via `/api/models`). */
export async function fetchHarveyModels(): Promise<ModelsResponse | null> {
  try {
    const res = await fetch("/api/models")
    if (!res.ok) return null
    const data = (await res.json()) as ModelsResponse
    if (!Array.isArray(data.models) || data.models.length === 0) return null
    return data
  } catch {
    return null
  }
}

/** Transcribes a recorded audio blob via our proxy. Throws on failure. */
export async function transcribeAudio(
  blob: Blob,
  opts?: { language?: string }
): Promise<string> {
  const form = new FormData()
  const ext = blob.type.includes("ogg")
    ? "ogg"
    : blob.type.includes("mp4") || blob.type.includes("m4a")
      ? "m4a"
      : "webm"
  form.append("file", blob, `recording.${ext}`)
  if (opts?.language) form.append("language", opts.language)

  const res = await fetch("/api/stt", { method: "POST", body: form })
  if (!res.ok) throw new Error(`Transcription failed (${res.status})`)
  const data = (await res.json()) as { text?: string }
  return (data.text ?? "").trim()
}

/** Synthesizes one utterance via our proxy; resolves to a playable object URL. */
export async function synthesizeSpeech(text: string): Promise<string> {
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  })
  if (!res.ok || !res.body) throw new Error(`Speech failed (${res.status})`)
  const blob = await res.blob()
  return URL.createObjectURL(blob)
}

/** Splits streamed text into speakable sentences (keeps the remainder for the
 *  next chunk). Returns complete sentences + trailing partial. */
export function takeSentences(buffer: string): {
  sentences: string[]
  rest: string
} {
  const sentences: string[] = []
  const rest = buffer
  const re = /[^.!?\n]+[.!?]+["')\]]*\s*|\n+/g
  let m: RegExpExecArray | null
  let consumed = 0
  while ((m = re.exec(rest)) !== null) {
    const s = m[0].trim()
    if (s) sentences.push(s.replace(/\s+/g, " ").trim())
    consumed = re.lastIndex
  }
  return { sentences, rest: rest.slice(consumed) }
}

/** Streams a chat completion; calls onToken per delta. `model` is honored by
 *  the proxy only when it is on the server allowlist. */
export async function streamHarveyChat(
  history: ChatMessage[],
  opts: {
    onToken: (delta: string) => void
    signal?: AbortSignal
    model?: string
  }
): Promise<void> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: history, model: opts.model }),
    signal: opts.signal,
  })

  if (!res.ok || !res.body) {
    throw new Error(`Chat request failed (${res.status})`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    let idx: number
    while ((idx = buffer.indexOf("\n\n")) >= 0) {
      const frame = buffer.slice(0, idx).trim()
      buffer = buffer.slice(idx + 2)
      if (!frame.startsWith("data:")) continue
      const payload = frame.slice(5).trim()
      if (payload === "[DONE]") return
      try {
        const json = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string } }>
        }
        const delta = json.choices?.[0]?.delta?.content
        if (delta) opts.onToken(delta)
      } catch {
        // keep-alive / partial frame — ignore
      }
    }
  }
}
