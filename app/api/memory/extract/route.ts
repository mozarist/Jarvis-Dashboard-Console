import { NextResponse } from "next/server"

import { getLlmConfig } from "@/lib/harvey-server"

/**
 * Memory auto-extract (Module 26). One cheap non-streaming completion per
 * turn: "pull durable facts from this exchange". Returns strict JSON facts;
 * the client dedups/merges into local memory (`lib/memory.ts`).
 * Best-effort by contract: any failure → 200 { facts: [] } (chat never waits
 * on memory). Never logs bodies.
 */
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const MAX_TURN_CHARS = 4000
const CATEGORIES = [
  "Preference",
  "Project",
  "People",
  "Decision",
  "Reminder",
] as const

type Fact = {
  title: string
  body: string
  category: (typeof CATEGORIES)[number]
}

const EXTRACT_PROMPT = `Extract durable facts worth remembering about the user from this exchange, for long-term personal memory. Only facts that stay true later: preferences, decisions, people, ongoing projects, reminders. Ignore chit-chat, one-off questions, secrets/passwords, and anything the assistant merely suggested.

Return ONLY a JSON array (no prose, no markdown fences), max 3 items:
[{"title":"short label max 8 words","body":"one sentence, max 120 chars","category":"Preference|Project|People|Decision|Reminder"}]
If nothing is worth remembering, return [].`

function sanitizeFacts(v: unknown): Fact[] {
  if (!Array.isArray(v)) return []
  const out: Fact[] = []
  for (const item of v.slice(0, 3)) {
    if (!item || typeof item !== "object") continue
    const f = item as Record<string, unknown>
    const title =
      typeof f.title === "string" ? f.title.trim().slice(0, 120) : ""
    const body = typeof f.body === "string" ? f.body.trim().slice(0, 600) : ""
    const category = (CATEGORIES as readonly string[]).includes(
      String(f.category)
    )
      ? (f.category as Fact["category"])
      : "Preference"
    if (title && body) out.push({ title, body, category })
  }
  return out
}

export async function POST(req: Request) {
  const empty = NextResponse.json({ facts: [] as Fact[] })
  const config = getLlmConfig()
  if (!config) return empty

  let body: { user?: string; assistant?: string }
  try {
    body = (await req.json()) as typeof body
  } catch {
    return empty
  }
  const user = (body.user ?? "").trim().slice(0, MAX_TURN_CHARS)
  const assistant = (body.assistant ?? "").trim().slice(0, MAX_TURN_CHARS)
  if (!user) return empty

  try {
    const res = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: config.defaultModel,
        stream: false,
        temperature: 0,
        messages: [
          { role: "system", content: EXTRACT_PROMPT },
          {
            role: "user",
            content: `User: ${user}\nAssistant: ${assistant.slice(0, 1500)}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(20000),
    })
    if (!res.ok) return empty
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const text = data.choices?.[0]?.message?.content ?? ""
    const match = text.match(/\[[\s\S]*\]/)
    if (!match) return empty
    return NextResponse.json({ facts: sanitizeFacts(JSON.parse(match[0])) })
  } catch {
    return empty
  }
}
