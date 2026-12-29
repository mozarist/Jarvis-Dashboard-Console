/**
 * Harvey brain client — talks to OUR proxy (`/api/chat`), never to a provider
 * directly. Provider base URL + API key stay server-only in env (`HARVEY_LLM_*`).
 * The wire format mirrors OpenAI chat completions, so swapping ZenModule /
 * OpenRouter / a local OpenJarvis server is an env change only.
 */

export type ChatMessage = { role: "user" | "assistant"; content: string }

export const HARVEY_SYSTEM_PROMPT = `You are H.A.R.V.E.Y (Helpful Ally Resolving Various Everyday Yikes), a personal AI workspace assistant for one user. Personality: warm but concise, proactive, a little playful — never corporate, never chirpy. Answer in the user's language (Indonesian or English). Keep replies short unless detail is asked for: a few sentences beats a wall of text. You help with planning, tasks, schedule, memory, and engineering work. If you don't know something, say so plainly instead of inventing facts.`

/** Streams a chat completion; calls onToken per delta, onDone when finished. */
export async function streamHarveyChat(
  history: ChatMessage[],
  opts: {
    onToken: (delta: string) => void
    signal?: AbortSignal
  }
): Promise<void> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: history }),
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
