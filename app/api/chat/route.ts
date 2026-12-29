import { NextResponse } from "next/server"

import { HARVEY_SYSTEM_PROMPT, type ChatMessage } from "@/lib/harvey-api"

/**
 * Harvey brain proxy — forwards chat completions (streaming SSE) to the
 * configured OpenAI-compatible provider. All provider config is server-only
 * env: HARVEY_LLM_BASE_URL / HARVEY_LLM_API_KEY / HARVEY_LLM_MODEL.
 * The browser only ever talks to this route.
 */
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type ChatBody = { messages?: ChatMessage[] }

export async function POST(req: Request) {
  const baseUrl = process.env.HARVEY_LLM_BASE_URL?.trim()
  const apiKey = process.env.HARVEY_LLM_API_KEY?.trim()
  const model = process.env.HARVEY_LLM_MODEL?.trim()

  if (!baseUrl || !apiKey || !model) {
    return NextResponse.json(
      { error: "Brain not configured (set HARVEY_LLM_* in .env.local)" },
      { status: 503 }
    )
  }

  let messages: ChatMessage[]
  try {
    const body = (await req.json()) as ChatBody
    messages = Array.isArray(body.messages) ? body.messages : []
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }
  if (messages.length === 0) {
    return NextResponse.json({ error: "messages is required" }, { status: 400 })
  }

  let upstream: Response
  try {
    upstream = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        stream: true,
        temperature: 0.7,
        messages: [
          { role: "system", content: HARVEY_SYSTEM_PROMPT },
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
