import { NextResponse } from "next/server"

import { getSttConfig } from "@/lib/harvey-server"

/**
 * Speech-to-text proxy — forwards an audio file upload to the configured
 * OpenAI-audio-compatible endpoint (`POST /audio/transcriptions`, multipart).
 * MVP provider: Groq Whisper. Swap `HARVEY_STT_BASE_URL` to a faster-whisper
 * server later with zero client changes.
 */
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const config = getSttConfig()
  if (!config) {
    return NextResponse.json(
      {
        error: "Speech-to-text not configured (set HARVEY_STT_* in .env.local)",
      },
      { status: 503 }
    )
  }

  let file: File | null = null
  let language: string | undefined
  try {
    const form = await req.formData()
    const f = form.get("file")
    if (f instanceof File) file = f
    const lang = form.get("language")
    if (typeof lang === "string" && lang.trim()) language = lang.trim()
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 })
  }
  if (!file) {
    return NextResponse.json(
      { error: "audio file is required" },
      { status: 400 }
    )
  }

  const upstreamForm = new FormData()
  upstreamForm.append("file", file, file.name || "recording.webm")
  upstreamForm.append("model", config.model)
  upstreamForm.append("response_format", "json")
  if (language) upstreamForm.append("language", language)

  let upstream: Response
  try {
    upstream = await fetch(`${config.baseUrl}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}` },
      body: upstreamForm,
      signal: req.signal,
    })
  } catch (err) {
    console.error("[api/stt] upstream fetch failed", err)
    return NextResponse.json(
      { error: "Transcription unreachable" },
      { status: 502 }
    )
  }

  if (!upstream.ok) {
    const detail = await upstream.text().catch(() => "")
    console.error(
      "[api/stt] upstream error",
      upstream.status,
      detail.slice(0, 300)
    )
    return NextResponse.json(
      { error: `Transcription error (${upstream.status})` },
      { status: 502 }
    )
  }

  const data = (await upstream.json().catch(() => null)) as {
    text?: string
  } | null
  const text = typeof data?.text === "string" ? data.text.trim() : ""
  return NextResponse.json({ text })
}
