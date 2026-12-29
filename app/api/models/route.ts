import { NextResponse } from "next/server"

import { getLlmConfig } from "@/lib/harvey-server"

/**
 * Lists the selectable brain models for the Assistant picker.
 * Source of truth is env (`HARVEY_LLM_MODELS` allowlist, falling back to the
 * default model) — the provider's full catalog is never exposed to clients.
 */
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const config = getLlmConfig()
  if (!config) {
    return NextResponse.json(
      { error: "Brain not configured (set HARVEY_LLM_* in .env.local)" },
      { status: 503 }
    )
  }

  return NextResponse.json({
    default: config.defaultModel,
    models: config.allowedModels,
  })
}
