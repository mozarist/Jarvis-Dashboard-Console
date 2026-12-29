import { NextResponse } from "next/server"

import { getLlmConfig } from "@/lib/harvey-server"

/** Brain health for the Settings status pill. Proxies the provider's
 *  GET /models (same probe OpenJarvis's own engine health uses). */
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const config = getLlmConfig()
  if (!config) {
    return NextResponse.json(
      { ok: false, detail: "not configured" },
      { status: 200 }
    )
  }
  try {
    const res = await fetch(`${config.baseUrl}/models`, {
      headers: config.apiKey
        ? { Authorization: `Bearer ${config.apiKey}` }
        : undefined,
      signal: AbortSignal.timeout(3000),
    })
    return NextResponse.json(
      res.ok
        ? { ok: true, detail: "connected" }
        : { ok: false, detail: `upstream ${res.status}` },
      { status: 200 }
    )
  } catch {
    return NextResponse.json(
      { ok: false, detail: "unreachable" },
      { status: 200 }
    )
  }
}
