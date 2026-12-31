# Session Handoff

## Last session (Module 25 — Tasks real + Home sync)
- User approved Module 24 (committed `70efa2b`), picked Tasks-real over other modules. Built: ISO due dates with one-time legacy migration (`lib/task-dates.ts`), sorted Tasks list (overdue→today→upcoming→undated→done), per-row editing (priority cycle, project input, native date picker, delete), overdue counter in header, Home Needs-attention first line counted live from the same storage. Snapshot now formats human dates. Note: two Home attention items (design sync, deploy) remain mock; migration in the user's browser can't be curl-verified (client-side), logic is deterministic.

## Last session (Module 24 — workspace-context injection)
- User approved Module 23 (committed `464a3cb`), picked workspace-context injection. Built `lib/workspace-context.ts`: client reads `harvey:tasks` (validated), builds a compact snapshot (active tasks priority-sorted, cap 6, + schedule cap 5), sends it per turn via `streamHarveyChat`'s new `context` param; `/api/chat` caps it at 2000 chars and appends it to the system prompt as a "from your data, don't invent" block. Wired into both Assistant and Voice. A/B verified: with context Harvey names today's real due tasks accurately; without it he honestly admits he can't read Tasks.

## Last session (Module 23 — live tool activity)
- User approved Module 22, then asked for Claude-web-style real-time activity ("pas dia lagi nyari di internet, ketahuan lagi akses pencarian"). Found OpenJarvis broadcasts live bus events over WS `/v1/agents/events` (`tool_call_start/end`, `inference_*`) — verified live mid-turn. Built server relay: `lib/openjarvis-events.ts` (one shared WS, backoff reconnect) → `/api/events` SSE → `subscribeToolActivity` in `lib/harvey-api.ts` → ephemeral live chips under the typing indicator while `thinking` (spinner → check/warning). Module 22 trace chips remain the persisted record. Verified: SSE captured start+end for `code_interpreter` during a 53×9 turn.

## Last session (Module 22 — tool-activity surfacing)
- User approved Module 21 (committed `87d84d2`), then filled `HARVEY_TTS_API_KEY` + `HARVEY_TTS_VOICE_ID` themselves — verified live: `/api/tts` returns 200 `audio/mpeg` (valid MP3). STT key still empty.
- User picked tool-activity surfacing for Module 22. Key finding from OpenJarvis source: agent SSE streams final text only (tool calls never enter it); traces (`GET /v1/traces`) record `tool_call` steps per turn. Built `/api/tools` proxy (match by query → `{tool, detail, ok}`), client fetch after each turn, chips under Harvey bubbles (Wrench + mono name + arg summary + Check/Warning), persisted in sessions. Verified E2E: calculator turn → `code_interpreter · print(29 * 31)` ✓.

## Last session (Module 21 — per-message read-aloud)
- User approved Module 20 (committed `04feed9`), then picked the next module: a volume/speaker icon on Harvey messages to hear them spoken (ElevenLabs), placed below the per-message avatar. Implemented: `SpeakerHigh`/`CircleNotch`/`Pause` toggle under the avatar in `MessageBubble`, single-flight playback via existing `/api/tts` + `synthesizeSpeech`, markdown stripped before synthesis, stop-on-session-switch, honest "add key+voice" notice when unconfigured. No server changes.
- Still pending user action: fill `HARVEY_TTS_API_KEY` + `HARVEY_TTS_VOICE_ID` in `.env.local` (currently empty; base URL/model set) and restart dev server. Same keys unlock Module 19 voice speech; STT key also still needed for voice input.

## Last session (Module 20 — OpenJarvis console smoke test)
- User approved Module 19, then redirected architecture: dashboard as console for OpenJarvis, model still ZenModule cloud (no local Ollama). Smoke-tested + wired: installed OpenJarvis server extra, found `litellm`/`openai_compat` config sections are silently ignored in this build (reused `vllm` engine as transport to ZenModule host, `VLLM_API_KEY` env at serve), streaming verified through the `orchestrator` agent, persona from client wins ("Aku OpenJarvis — … biasa dipanggil H.A.R.V.E.Y"), repointed dashboard env to loopback `:8000`, made API key optional, added `/api/health` + Settings → Connection tab. Console E2E verified (health connected, models, persona).
- Server is running in background for the session (pidfile `/tmp/opencode/jarvis.pid`); restart command in docs. Config backup at `~/.openjarvis/config.toml.bak-module20`.

## Last session (Module 19 — voice MVP, push-to-talk)
- User approved Module 18, picked push-to-talk + user fills own keys. Built: `/api/stt` (Groq default, faster-whisper-swappable via env) + `/api/tts` (ElevenLabs) proxies, client helpers (transcribe/synthesize/sentence splitter), voice stage rewritten to a real mic pipeline (MediaRecorder → STT → chat stream → TTS queue → playback) with live amplitudes (~10fps), real mutes, session persistence shared with text chat. Mock script/timers deleted. Keys still empty in `.env.local` — proxies return clean 503s until the user fills them.
- Validation: tsc ✓, eslint ✓, build ✓, runtime routes 200, keyless proxy calls return 503 JSON (no crash).

## Last session (Module 18 — model picker + persona)
- User approved Module 17 ("issues later"). Implemented 18: server-only `lib/harvey-server.ts` (LLM config + rich persona prompt with env user name), `/api/models` route, `/api/chat` allowlist-validated per-request model, header model picker persisted per-session. Verified persona live ("I'm H.A.R.V.E.Y … you're Azzam Mozarist"), disallowed model falls back to default. Revisions: OpenCode-style boxed composer (picker moved into toolbar) + sidebar New chat sentinel fix; markdown bubble renderer (dependency-free, safe); avatar faces at 28px+ with opt-out pointer tracking.
- Validation: tsc ✓, eslint ✓, build ✓, runtime `/api/models` + persona E2E ✓.

## Last session (Module 17 — chat sessions)
- User approved Module 16, then (planning) chose: localStorage sessions, ChatGPT semantics (Home `?q=` → new session + auto-send), model picker mid-session allowed, rich persona — split into 17 (sessions) then 18 (picker+persona). Implemented 17: `lib/chat-sessions.ts`, session boot/resume/New chat/delete/list, empty state, seed mock deleted. Two build snags fixed (React 19 `useRef` arg; persist moved out of effect per lint rule). Pre-approval revision (user): panel-default fix (stale legacy key migrated to closed), sidebar primary New chat button (Quick Create pattern; `__new__` sentinel fix — clearing the pointer alone resumed the latest session), Ctrl/Cmd+Shift+O shortcut (+ help listing), Recent chats group in sidebar via sessions-changed event, OpenCode-style boxed composer (textarea + toolbar, model picker moved into it).
- Validation: tsc ✓, eslint ✓, build ✓, runtime `/`, `/assistant`, `/assistant?q=` 200; mock seed 0 hits; empty-state copy present.

## Last session (Module 16 — cloud chat MVP)
- User approved Module 15 (committed `7b8544a`). Smoke-tested ZenModule first (models/stream OK), then built: `/api/chat` proxy (server-only `HARVEY_LLM_*`), SSE client in `lib/harvey-api.ts`, Assistant streams live (thinking→speaking→success/error), `mockHarveyReply` deleted. Brain key copied from OpenCode config into `.env.local` (never displayed/committed). Provider sends `reasoning_content` deltas pre-answer — client ignores them.
- Validation: tsc ✓, eslint ✓, build ✓, E2E proxy stream ✓ (`proxy online`), routes 200.

## Last session (Module 15 — rebrand to H.A.R.V.E.Y)
- User approved Module 14 (committed `6ea4928`), then directed a full rebrand before cloud integration (template/open-source goal: personal data must never reach GitHub). Renamed everything: brand/tagline, titles, identifiers, `components/harvey/`, CSS tokens, palette event, storage keys with legacy-read fallback. Personal name moved to env: `.env.local` (gitignored) sets `HARVEY_USER_NAME` — greeting + sidebar show "Azzam Mozarist"/"AM" locally while committed code defaults to "Your Name". `.env.example` template created (HARVEY_*), gitignore exception so it can be committed while secrets stay local.
- Validation: tsc ✓, eslint ✓, build ✓, runtime routes 200, `H.A.R.V.E.Y` present / `J.A.R.V.I.S` + `Azzam` 0 hits in HTML, title `Assistant · H.A.R.V.E.Y`. Remaining `jarvis` in code = repo-name mock texts (intentional) + legacy storage fallbacks.

## Last session (Module 14 — polish)
- User approved Module 13 (committed `7216af0`), picked Module 14 = items 1–4 + 6 (404, tab titles, meta, shortcut help, font-mono verify), 404 with error entity. Implemented all + topbar collapse fix (user-reported: header `left` stuck at expanded width). 404 needed a client/server split (Phosphor SSR rule) after first build failed.
- Validation: tsc ✓, eslint ✓, build ✓, runtime all routes 200, unknown route 404 with entity page, titles per route verified, header `?` button present.
- Follow-ups (user): Assistant any-key → composer focus (char appended via state); topbar breadcrumb now route-aware (derived from `navGroups`); notification badge shrunk/off-corner with ring.

## Last session (Module 13 — Home greeting-first redesign)
- User approved Module 12 (committed `1b10aa1`) and picked direction A + retire metric cards. Home rewritten: hero greeting + living entity (128px), direct ask bar (`?q=` handoff) + suggestion chips, "Needs attention" + "Up next" cards. Metric grid and recent-activity card removed from Home.
- Validation: tsc ✓, eslint ✓, build ✓, runtime `/` + `/assistant` 200 with new sections present.
- Revision (user): idle eyes follow pointer (ref + rAF, reduced-motion/fine-pointer gated); user renamed to Azzam Mozarist (greeting "Azzam", sidebar profile; initials AM kept). Revision 2 (centered glow + pill + peek) was called "AI slop" → Revision 3 left-aligned/plain, Revision 4 restored centered stage + peek with subtle single-hue teal wash (4–14% alpha). Revision 5: ask bar `rounded-2xl` composer pattern (not pill), entity 168px, date eyebrow + "All quiet…" headline removed. Revision 6 moved the state badge to the sidebar; Revision 7 (current) deleted it entirely — hero taller (`92svh`), peek shallower (`-mt-10`).

## Current state
- Modules 0–8, 10–27 implemented; 9 deferred. Module 25 status: **approved by user** (incl. rev 19 pointer-drag rewrite), committed `a3bede0` + `997c9dd`. Modules 26 (Memory real: manual CRUD + "Ingat ini" + auto-extract per turn + prompt injection) and 27 (Character polish: `lib/character.ts` + root `HARVEY.md`, no em dashes in prompt/context path) **approved by user (2026-12-31), committed locally by agent**. Next module **on hold per user** (Connected Apps real queued). **Workflow rule (user, 2026-12-31): on approval the agent commits immediately (local only, never push) and continues to the next module** — see `AGENTS.md`. `HARVEY_TTS_*` filled + verified live; `HARVEY_STT_API_KEY` still empty (voice input test pending Groq key). Dashboard talks to OpenJarvis (loopback) via `.env.local`, including the live-events WS relay and per-turn workspace-context injection.
- **"Harvey mikir terus" root cause (fixed 2026-12-31):** two client bugs, not the brain. (1) StrictMode dev remount ran the unmount cleanup `abortRef.current?.abort()`, killing the Home `?q=` auto-send at ~78ms; the AbortError catch returned without clearing `thinking` → spinner stuck forever. Cleanup no longer aborts (explicit New chat/session switch still does). (2) Message IDs restarted at `m1001` on every reload, colliding with persisted history so replies overwrote old bubbles and the new message looked unanswered; IDs are now timestamp-unique and legacy duplicates are re-keyed on load (`dedupeMessageIds`). Also `notifySessionsChanged()` is deferred out of the `setSessions` updater (no more setState-during-render warning), and `?q=` is stripped from the URL after auto-send so refresh doesn't replay. Brain itself healthy: `/health` fast, raw completions ~1.1–1.3s, live auto-extract verified (`source: "auto"` entries saved). Provider tail latency occasionally 6–20s; OpenJarvis startup probe can still wedge on boot — restart via dock icon/foreground if `/health` never binds.

## Boot sequence (every laptop restart)
Two processes, order doesn't matter — dashboard retries honestly until both are up:
1. `jarvis serve` (OpenJarvis brain) — `VLLM_API_KEY=<zenmodule key from ~/.config/opencode/opencode.jsonc provider zenroute> jarvis serve --host 127.0.0.1 --port 8000 --engine vllm --model deepseek-v4.1-flash` (~10s to ready; verify `curl http://127.0.0.1:8000/health` → `{"status":"ok"}`)
2. `npm run dev` in `jarvis-dashboard` (:3000)
Check: Settings → Connection shows Connected. `jarvis init` is NOT needed again (config already set up; only run when config is missing). STT key still empty → voice input stays text-only until `HARVEY_STT_API_KEY` (Groq) is filled in `.env.local`.
**Headless launcher (2026-12-30):** click **H.A.R.V.E.Y** on the Desktop or in the dock (`harvey.desktop` pinned to GNOME favorites) — no terminal windows at all. `~/.local/bin/harvey-stack` reads the key at runtime from `~/.config/opencode/opencode.jsonc` (`providers.zenroute.settings.apiKey`, recursive — never written to disk), starts brain + dashboard detached (`setsid nohup`, logs to `~/.local/share/harvey-stack/{brain,dashboard}.log`, pids alongside), waits for health, opens the browser. Per-service idempotent: only the down service is (re)started. **Stop:** app-list entry "H.A.R.V.E.Y — Stop" or `~/.local/bin/harvey-stop` (kills pidfiles + clears :8000/:3000 leftovers).

## Important context that may be lost
- shadcn here uses Base UI, not Radix — check `@base-ui/react` APIs.
- Always read `node_modules/next/dist/docs/` before Next 16 code (breaking changes).
- Theme is user-owned: never redefine tokens/radius/fonts; tactile styling layered via utilities only.

## Next recommended action
Modules 26 + 27 approved and committed locally (agent, per workflow rule). **Next module on hold per user (2026-12-31)** — do not auto-start. When user resumes: **Connected Apps real** → **Harvey tool access**. After that: Projects, Daily Planner, real schedule data, voice live test (STT key), hands-free VAD. Keep both processes up per "Boot sequence" above (or the headless launcher/dock icon); Settings → Connection should show Connected.

## Open issues
- None blocking. Verify `--font-mono` theme mapping if monospace needed later.
