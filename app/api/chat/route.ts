import { NextResponse } from "next/server"

import type { ChatMessage } from "@/lib/harvey-api"
import { buildSystemPrompt, getLlmConfig } from "@/lib/harvey-server"

/**
 * Harvey brain proxy — forwards chat completions (streaming SSE) to the
 * configured OpenAI-compatible provider. All provider config is server-only
 * env: HARVEY_LLM_BASE_URL / HARVEY_LLM_API_KEY / HARVEY_LLM_MODEL /
 * HARVEY_LLM_MODELS (allowlist). The browser only ever talks to this route.
 * A client-sent `model` is honored only if it's on the server allowlist.
 */
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type ChatBody = { messages?: ChatMessage[]; model?: string; context?: string }

/** Workspace snapshot cap — generous for a compact summary, hard stop
 *  against prompt-injection via an oversized client payload. */
const MAX_CONTEXT_CHARS = 2000

export async function POST(req: Request) {
  const config = getLlmConfig()
  if (!config) {
    return NextResponse.json(
      { error: "Brain not configured (set HARVEY_LLM_* in .env.local)" },
      { status: 503 }
    )
  }

  let messages: ChatMessage[]
  let requestedModel: string | undefined
  let workspaceContext = ""
  try {
    const body = (await req.json()) as ChatBody
    messages = Array.isArray(body.messages) ? body.messages : []
    requestedModel =
      typeof body.model === "string" && body.model.trim()
        ? body.model.trim()
        : undefined
    if (typeof body.context === "string" && body.context.trim()) {
      workspaceContext = body.context.trim().slice(0, MAX_CONTEXT_CHARS)
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }
  if (messages.length === 0) {
    return NextResponse.json({ error: "messages is required" }, { status: 400 })
  }

  const model =
    requestedModel && config.allowedModels.includes(requestedModel)
      ? requestedModel
      : config.defaultModel

  let upstream: Response
  try {
    upstream = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model,
        stream: true,
        temperature: 0.7,
        messages: [
          {
            role: "system",
            content: workspaceContext
              ? `${buildSystemPrompt()}\n\nKonteks workspace saat ini (dari data pengguna — gunakan untuk menjawab soal tugas/jadwal, jangan mengarang di luar ini):\n${workspaceContext}`
              : buildSystemPrompt(),
          },
          ...messages,
        ],
      }),
      signal: req.signal,
    })
  } catch (err) {
    console.error("[api/chat] upstream fetch failed", err)
    return NextResponse.json({ error: "Brain unreachable" }, { status: 502 })
  }

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "")
    console.error(
      "[api/chat] upstream error",
      upstream.status,
      detail.slice(0, 300)
    )
    return NextResponse.json(
      { error: `Brain error (${upstream.status})` },
      { status: 502 }
    )
  }

  return new Response(upstream.body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  })
}
