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

/** One tool the brain used during a turn (surfaced after the answer). */
export type ToolActivity = { tool: string; detail: string; ok: boolean }

/** Fetches tool activity for the turn that asked `query` (OpenJarvis traces,
 *  via our proxy). Best-effort: empty array on any failure. */
export async function fetchHarveyTools(query: string): Promise<ToolActivity[]> {
  try {
    const res = await fetch(`/api/tools?q=${encodeURIComponent(query)}`)
    if (!res.ok) return []
    const data = (await res.json()) as { tools?: ToolActivity[] }
    return Array.isArray(data.tools) ? data.tools : []
  } catch {
    return []
  }
}

/** Live tool activity while a turn runs (Module 23): fired from the
 *  provider's real-time event stream via our `/api/events` SSE relay. */
export type LiveToolEvent =
  | { phase: "start"; tool: string; detail: string }
  | { phase: "end"; tool: string; ok: boolean }

/** Subscribes to live agent events; calls `onEvent` for tool_call frames.
 *  Returns an unsubscribe function. Best-effort: silently no-ops when the
 *  event stream is unavailable (e.g. direct cloud provider, no WS relay). */
export function subscribeToolActivity(
  onEvent: (event: LiveToolEvent) => void
): () => void {
  if (typeof EventSource === "undefined") return () => {}
  let source: EventSource | null = null
  try {
    source = new EventSource("/api/events")
  } catch {
    return () => {}
  }
  source.onmessage = (evt) => {
    try {
      const data = JSON.parse(evt.data) as {
        type?: string
        data?: Record<string, unknown>
      }
      if (data.type === "tool_call_start") {
        const tool = data.data?.tool
        if (typeof tool === "string") {
          onEvent({
            phase: "start",
            tool,
            detail: summarizeToolArgs(data.data?.arguments),
          })
        }
      } else if (data.type === "tool_call_end") {
        const tool = data.data?.tool
        if (typeof tool === "string") {
          onEvent({ phase: "end", tool, ok: data.data?.success !== false })
        }
      }
    } catch {
      // heartbeat / malformed frames are ignored
    }
  }
  source.onerror = () => {
    // EventSource auto-reconnects; a dead stream just means no live chips.
  }
  return () => source?.close()
}

/** Short argument summary for a live chip (mirrors the traces proxy). */
function summarizeToolArgs(args: unknown): string {
  if (!args || typeof args !== "object") return ""
  const record = args as Record<string, unknown>
  for (const key of ["code", "command", "query", "path", "url", "pattern"]) {
    const v = record[key]
    if (typeof v === "string" && v.trim()) {
      const clean = v.replace(/\s+/g, " ").trim()
      return clean.length > 60 ? `${clean.slice(0, 60)}…` : clean
    }
  }
  const first = Object.values(record).find((v) => typeof v === "string")
  if (typeof first === "string") {
    const clean = first.replace(/\s+/g, " ").trim()
    return clean.length > 60 ? `${clean.slice(0, 60)}…` : clean
  }
  return ""
}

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

/** Auto-extracts durable facts from one finished turn (Module 26).
 *  Best-effort: empty array on any failure — chat never waits on memory. */
export async function extractMemoryFacts(
  user: string,
  assistant: string
): Promise<Array<{ title: string; body: string; category: string }>> {
  try {
    const res = await fetch("/api/memory/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user, assistant }),
    })
    if (!res.ok) return []
    const data = (await res.json()) as { facts?: unknown }
    return Array.isArray(data.facts)
      ? (data.facts as Array<{ title: string; body: string; category: string }>)
      : []
  } catch {
    return []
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
 *  the proxy only when it is on the server allowlist. `context` is an
 *  optional workspace snapshot injected into the system prompt server-side. */
export async function streamHarveyChat(
  history: ChatMessage[],
  opts: {
    onToken: (delta: string) => void
    signal?: AbortSignal
    model?: string
    context?: string
  }
): Promise<void> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: history,
      model: opts.model,
      context: opts.context,
    }),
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
