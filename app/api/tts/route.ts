import { NextResponse } from "next/server"

import { getTtsConfig } from "@/lib/harvey-server"

/**
 * Text-to-speech proxy — synthesizes one utterance with ElevenLabs
 * (streaming endpoint, piped straight through as audio/mpeg).
 * Key + voice id stay server-only.
 */
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type TtsBody = { text?: string }

export async function POST(req: Request) {
  const config = getTtsConfig()
  if (!config) {
    return NextResponse.json(
      {
        error: "Text-to-speech not configured (set HARVEY_TTS_* in .env.local)",
      },
      { status: 503 }
    )
  }

  let text = ""
  try {
    const body = (await req.json()) as TtsBody
    text = typeof body.text === "string" ? body.text.trim() : ""
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }
  if (!text) {
    return NextResponse.json({ error: "text is required" }, { status: 400 })
  }

  let upstream: Response
  try {
    upstream = await fetch(
      `${config.baseUrl}/text-to-speech/${encodeURIComponent(config.voiceId)}/stream`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "xi-api-key": config.apiKey,
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          model_id: config.modelId,
          output_format: "mp3_44100_128",
        }),
        signal: req.signal,
      }
    )
  } catch (err) {
    console.error("[api/tts] upstream fetch failed", err)
    return NextResponse.json(
      { error: "Speech synthesis unreachable" },
      { status: 502 }
    )
  }

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "")
    console.error(
      "[api/tts] upstream error",
      upstream.status,
      detail.slice(0, 300)
    )
    return NextResponse.json(
      { error: `Speech error (${upstream.status})` },
      { status: 502 }
    )
  }

  return new Response(upstream.body, {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-cache",
    },
  })
}
