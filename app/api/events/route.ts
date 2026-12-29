import { getLlmConfig } from "@/lib/harvey-server"
import { subscribeAgentEvents, type AgentEvent } from "@/lib/openjarvis-events"

/**
 * Live agent-activity stream (Module 23). SSE proxy over the shared
 * OpenJarvis WebSocket relay (`lib/openjarvis-events.ts`): the browser gets
 * `data: {type, timestamp, data}` frames for inference/tool events plus
 * periodic `: heartbeat` comments. Provider URL stays server-only.
 */
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const config = getLlmConfig()
  if (!config) {
    return new Response('data: {"type":"unconfigured"}\n\n', {
      headers: { "Content-Type": "text/event-stream; charset=utf-8" },
    })
  }

  const encoder = new TextEncoder()
  let unsubscribe: (() => void) | null = null
  let heartbeat: ReturnType<typeof setInterval> | null = null

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (event: AgentEvent) => {
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
          )
        } catch {
          // client gone — cleanup runs on cancel
        }
      }
      unsubscribe = subscribeAgentEvents(config.baseUrl, send)
      heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"))
        } catch {
          // closed
        }
      }, 25_000)
    },
    cancel() {
      unsubscribe?.()
      if (heartbeat) clearInterval(heartbeat)
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  })
}
