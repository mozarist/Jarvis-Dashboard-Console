/**
 * Server-only live-events relay (Module 23). OpenJarvis broadcasts agent
 * activity (`inference_start`, `tool_call_start`, …) over a WebSocket at
 * `/v1/agents/events`. The browser must never see the provider base URL, so
 * this module holds ONE WebSocket to the configured provider and fans events
 * out to subscribed SSE clients (`app/api/events`). Reconnects with backoff.
 *
 * Events carry no turn correlation id — clients scope them to their active
 * request window. Fine for a single-user console; persisted tool chips still
 * come from traces (Module 22), matched by query.
 */

export type AgentEvent = {
  type: string
  timestamp: number
  data: Record<string, unknown>
}

type Listener = (event: AgentEvent) => void

const listeners = new Set<Listener>()
let socket: WebSocket | null = null
let connecting = false
let retryTimer: ReturnType<typeof setTimeout> | null = null
let retryDelay = 1000

function wsUrlFor(baseUrl: string): string {
  const wsBase = baseUrl
    .replace(/^https:/, "wss:")
    .replace(/^http:/, "ws:")
    .replace(/\/$/, "")
  return `${wsBase}/agents/events`
}

function broadcast(event: AgentEvent) {
  for (const listener of listeners) {
    try {
      listener(event)
    } catch {
      // one broken client must not starve the others
    }
  }
}

function scheduleReconnect(baseUrl: string) {
  if (retryTimer) return
  retryTimer = setTimeout(() => {
    retryTimer = null
    connect(baseUrl)
  }, retryDelay)
  retryDelay = Math.min(retryDelay * 2, 30_000)
}

function connect(baseUrl: string) {
  if (socket || connecting || listeners.size === 0) return
  connecting = true
  let ws: WebSocket
  try {
    ws = new WebSocket(wsUrlFor(baseUrl))
  } catch {
    connecting = false
    scheduleReconnect(baseUrl)
    return
  }
  socket = ws
  ws.addEventListener("open", () => {
    connecting = false
    retryDelay = 1000
  })
  ws.addEventListener("message", (evt) => {
    try {
      const parsed = JSON.parse(String(evt.data)) as AgentEvent
      if (parsed && typeof parsed.type === "string") broadcast(parsed)
    } catch {
      // ignore non-JSON frames
    }
  })
  const down = () => {
    connecting = false
    if (socket === ws) socket = null
    if (listeners.size > 0) scheduleReconnect(baseUrl)
  }
  ws.addEventListener("close", down)
  ws.addEventListener("error", down)
}

/** Subscribe to live provider events. Returns an unsubscribe function;
 *  the shared socket opens on first subscriber and closes when the last
 *  one leaves. */
export function subscribeAgentEvents(
  baseUrl: string,
  listener: Listener
): () => void {
  listeners.add(listener)
  connect(baseUrl)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      if (retryTimer) {
        clearTimeout(retryTimer)
        retryTimer = null
      }
      retryDelay = 1000
      try {
        socket?.close()
      } catch {
        // already closed
      }
      socket = null
      connecting = false
    }
  }
}
