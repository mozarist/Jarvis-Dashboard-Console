import { NextResponse } from "next/server"

import { getLlmConfig } from "@/lib/harvey-server"

/**
 * Tool-activity proxy (Module 22). The OpenJarvis agent stream only carries
 * the final answer text — tool executions stay server-side. But every turn
 * is recorded as a trace (`GET /v1/traces`) with `tool_call` steps, so after
 * a turn finishes the client asks here for the tools that turn used.
 * Matches by query (last user message) so only this turn's tools surface.
 */
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export type ToolActivity = {
  tool: string
  /** Short human-readable summary of the arguments. */
  detail: string
  ok: boolean
}

type TraceStep = {
  step_type?: string
  data?: Record<string, unknown>
  input?: Record<string, unknown>
  output?: Record<string, unknown>
}

type Trace = {
  query?: string
  steps?: TraceStep[]
}

function summarizeArgs(args: unknown): string {
  if (!args || typeof args !== "object") return ""
  const record = args as Record<string, unknown>
  // Prefer the most informative string field, truncated for a chip.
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

function toolsFromTrace(trace: Trace): ToolActivity[] {
  const tools: ToolActivity[] = []
  for (const step of trace.steps ?? []) {
    if (step.step_type !== "tool_call") continue
    const data = (step.data ?? {}) as Record<string, unknown>
    const input = (step.input ?? {}) as Record<string, unknown>
    const output = (step.output ?? {}) as Record<string, unknown>
    const tool = data.tool ?? input.tool
    if (typeof tool !== "string" || !tool) continue
    const detail = summarizeArgs(data.arguments ?? input.arguments)
    const success = data.success ?? output.success
    tools.push({ tool, detail, ok: success !== false })
  }
  return tools
}

export async function GET(req: Request) {
  const config = getLlmConfig()
  if (!config) {
    return NextResponse.json({ tools: [] }, { status: 200 })
  }
  const query = new URL(req.url).searchParams.get("q") ?? ""
  if (!query) {
    return NextResponse.json({ tools: [] }, { status: 200 })
  }

  try {
    const res = await fetch(`${config.baseUrl}/traces?limit=5`, {
      headers: config.apiKey
        ? { Authorization: `Bearer ${config.apiKey}` }
        : undefined,
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return NextResponse.json({ tools: [] }, { status: 200 })
    const data = (await res.json()) as { traces?: Trace[] }
    const traces = Array.isArray(data.traces) ? data.traces : []
    // Latest matching trace wins (traces come back newest first).
    const match = traces.find((t) => t.query === query) ?? traces[0]
    const tools = match ? toolsFromTrace(match) : []
    return NextResponse.json({ tools }, { status: 200 })
  } catch {
    return NextResponse.json({ tools: [] }, { status: 200 })
  }
}
