# Jarvis — Implementation Progress

## Module status
| Module | Name | Status |
|---|---|---|
| 0 | Project Audit & Design Foundation | Approved |
| 1 | Application Shell | Approved |
| 2 | Jarvis Visual Identity | Approved |
| 3 | Home Dashboard | Approved |
| 4 | Assistant Workspace | Approved (incl. user layout tweaks) |
| 5 | Voice Experience | Approved |
| 6 | Productivity & Workspace Pages | Approved |
| 7 | Global Interactions & QA | Approved |
| 8 | Integration Polish | Approved |
| 9 | Login & Profile | Skipped (user, deferred) |
| 10 | Remove mock markers | Approved |
| 11 | Assistant fixed-height + collapsible panel | Approved |
| 12 | Visual identity v2 | Approved |
| 13 | Home greeting-first redesign | Approved |
| 14 | Polish | Approved |
| 15 | Rebrand to H.A.R.V.E.Y | Approved |
| 16 | Cloud chat MVP | Approved |
| 17 | Chat sessions | Approved |
| 18 | Model picker + persona | Approved |
| 19 | Voice MVP (push-to-talk) | Approved |
| 20 | OpenJarvis console smoke test | Approved |
| 21 | Per-message read-aloud (ElevenLabs) | Approved |

| 22 | Tool-activity surfacing | Approved |
| 23 | Live tool activity (real-time) | Approved |
| 24 | Workspace-context injection | Done — pending user approval |

**Current module:** 24 (awaiting approval). **Approved modules:** 0–8, 10–23. **Skipped:** 9 (Login & Profile, user-deferred). **Pending user feedback:** ask "task apa yang aktif hari ini?" in the UI and confirm Harvey names real tasks; `HARVEY_STT_API_KEY` still empty (voice input test pending Groq key).

## Module 18 — files changed
- Created: `lib/harvey-server.ts` (server-only LLM config + system prompt builder), `app/api/models/route.ts`.
- Modified: `app/api/chat/route.ts` (allowlist-validated per-request model + server-built prompt), `lib/harvey-api.ts` (prompt removed client-side; `model` param + `fetchHarveyModels`), `components/assistant/assistant-workspace.tsx` (header model picker, per-session model, Model row in context card), `.env.example`/`.env.local` (`HARVEY_LLM_MODELS`), `docs/*`.

## Module 18 — decisions
- Model selection is server-enforced: client may send `model`, proxy honors it only if in `HARVEY_LLM_MODELS` allowlist (comma-separated env; unset = only the default). This keeps a public template from becoming an open billing proxy with the operator's key.
- Persona moved server-side: `buildSystemPrompt()` in `lib/harvey-server.ts` injects `HARVEY_USER_NAME` from env, so identity + user name are known to every model/turn without exposing env to the browser. Verified live: "Who are you… my name?" → "I'm H.A.R.V.E.Y … and you're Azzam Mozarist." Disallowed model id falls back to default (200, no error bubble).
- Picker: compact Base UI `Select` in the Assistant header (hidden <sm), catalog from `GET /api/models`. Selection persists per-session (`ChatSession.model`) and applies from the next turn; history is resent in full every turn, so switching models mid-session keeps context (transcript-based, provider-stateless). New sessions default to the env default model.
- Local instance allowlist set to all three ZenModule models (`deepseek-v4.1-flash,muse-ember-1.1,subq-savant-1.4`); `.env.example` ships empty (= default only).
- **Markdown rendering (user revision)**: bubbles rendered raw text before (literal `**`, no line breaks). Added `MarkdownText`: safe React-element rendering (never `dangerouslySetInnerHTML`) for paragraphs, bold/italic, inline code, safe links (http/https/mailto only), lists, blockquotes, headings, fenced code, hr. User bubbles stay plain with `whitespace-pre-wrap`.
- **Avatar faces (user revision)**: face threshold lowered 48px → 28px, so chat avatars (32px) and the header entity (44px) now show eyes. Pointer tracking stays opt-in per size (`>=48px` default) with explicit `trackEyes` prop — chat avatars pass `trackEyes={false}` so they never chase the cursor.

## Module 15 — files changed
- Renamed (git mv): `components/jarvis/*` → `components/harvey/` (`harvey-entity.tsx`, `harvey-visualizer.tsx`, `harvey-types.ts`).
- Modified (brand sweep): `app/layout.tsx` (titles), `app/not-found.tsx`, `app/(dashboard)/page.tsx`, `components/app-sidebar.tsx` (brand + tagline), `components/site-header.tsx` (breadcrumb via nav), `components/assistant/assistant-workspace.tsx`, `components/home/home-sections.tsx`, `components/voice/voice-stage.tsx`, `components/command-palette.tsx`, `components/not-found-actions.tsx`, `components/shortcut-help.tsx`, `components/workspace/{apps,engineering,memory,settings}-workspace.tsx`, `app/globals.css` (tokens/keyframes/classes), `lib/navigation.ts`, `lib/local-store.ts` (key migration), `lib/mock/{assistant,commands,home,voice,workspace}.ts`, `docs/*`.
- Created: `.env.example` (HARVEY_* template), `lib/user-profile.ts` (neutral env-backed profile module); Modified: `.gitignore` (`!.env.example` exception so the template is committable while real env files stay ignored), `lib/navigation.ts` (re-exports profile), `app/(dashboard)/page.tsx` (greeting from profile).

## Module 15 — decisions
- Brand: **H.A.R.V.E.Y** = *Helpful Ally Resolving Various Everyday Yikes* (user, playful + copyright-safe successor to J.A.R.V.I.S). Total rename: display copy, identifiers (`HarveyEntity/State`, `AskHarvey`, `mockHarveyReply`), CSS tokens/classes/keyframes (`--animate-harvey-*`), palette event (`harvey:open-palette`), storage keys (`harvey:*`).
- Personal data scrubbed for the open-source template goal: no name hardcoding in committed code. **Revision (user): "I still want my name"** — owner name/role now come from `HARVEY_USER_NAME`/`HARVEY_USER_ROLE` env (`.env.local`, gitignored); committed defaults stay generic ("Your Name"/"YN"). Greeting uses the first name from the env profile; initials derived from it. Profile lives in neutral `lib/user-profile.ts` (icon-free) because `lib/navigation.ts` carries Phosphor icons and `page.tsx` is a Server Component — importing it there broke the build (`createContext` SSR error), same boundary rule as `lib/sidebar-width.ts`. **Sidebar fix (user):** the sidebar footer still showed "Your Name" — it's a client component and non-`NEXT_PUBLIC_` env never reaches the browser bundle. Layout (server) now passes `userProfile` to `AppSidebar` as a prop. Verified: HTML shows "Azzam Mozarist" (name + tooltip), 0× "Your Name", greeting "Good afternoon, Azzam"; `.env.local` is ignored by git.
- Storage migration: reads fall back `harvey:*` → legacy `jarvis:*` (local-store generic fallback + explicit legacy reads for recents/panel); writes always to the new keys. Existing tasks/settings/recents survive.
- Kept intentionally: literal repo name `jarvis-dashboard` in engineering mock texts (8 hits, user decision — it's the folder name, not the product brand) and historical docs entries for Modules 0–14.
- Template safety: `.env*` ignored; `!.env.example` exception added. Future keys live only in `.env.local` (never committed). GitHub repo itself (`Jarvis-Dashboard-Console`) rename/README is the user's call on GitHub, out of code scope.
- Env naming for upcoming integration modules is born as `HARVEY_LLM_*` / `HARVEY_STT_*` / `HARVEY_TTS_*` (see `.env.example`).

## Module 17 — files changed
- Created: `lib/chat-sessions.ts` (session model, load/save with validation, title derivation, sessions-changed event, new-session sentinel).
- Modified: `components/assistant/assistant-workspace.tsx` (session boot semantics, persist-on-mutation, auto-send `?q=`, Chats list + New chat + delete, empty state, real session metadata, Ctrl/Cmd+Shift+O new-chat chord, panel default fix, OpenCode-style composer), `components/app-sidebar.tsx` (primary "New chat" button + Recent chats group), `components/shortcut-help.tsx` (new-chat shortcut listed), `lib/mock/assistant.ts` (seed `initialMessages` deleted), `docs/*`.

## Module 17 — decisions
- Storage: localStorage `harvey:chat-sessions` (array) + `harvey:chat-current` (pointer), validated on read (corrupt entries dropped; only user/harvey messages kept — collaborator demo content never persists). Empty sessions are never saved.
- Semantics (ChatGPT-style, user-picked revision): `?q=` from Home/palette/needs-attention always creates a NEW session and **auto-sends** the prompt (was prefill-only). Plain `/assistant` (sidebar) resumes the last session or starts blank. Panel: "Chats" list (title from first user message, date + count, active highlighted, hover-delete) + **New chat** button; header badge shows the current session title; session-context card shows real title/started time.
- Persistence is called from mutation points (not an effect — `react-hooks/set-state-in-effect` lint). `current.messages` is the single source of truth; `messages` state mirrors it for rendering. Title auto-derives from the first user message (40 chars), no LLM titling.
- Boot uses a lazy ref-guard initializer (same pattern as panel hydration) so SSR/first paint doesn't flash seeded content — seed deleted entirely, verified 0 hits in HTML.
- **Revision (user, pre-approval)**: (1) Panel kept reopening on every visit — cause: stale legacy `jarvis:assistant-panel-open=true` read as fallback each boot. Now the new key defaults `false`, legacy is migrated once (write new key `false`, remove legacy). (2) Sidebar gets a primary **New chat** button (shadcn blocks "Quick Create" pattern: full-width primary, `+` badge, plain-text `Ctrl+Shift+O` hint — the `⌃⇧O` glyphs rendered as arrows, replaced) above nav groups. **Bug found in review**: it only cleared the current pointer, and boot falls back to the latest session when pointer is null — so it resumed instead of blanking. Fixed with a `__new__` sentinel (`markNewSession`/`consumeNewSessionMark`) distinct from "never chosen". (3) Shortcut **Ctrl/Cmd+Shift+O** starts a new chat in Assistant (ChatGPT's chord), listed in the `?` help dialog. (4) **Recent chats** group at the bottom of the sidebar (top 8, active highlighted, click → open + set current), refreshed via a `harvey:sessions-changed` window event dispatched on every session mutation; hidden when collapsed to icons.
- **Composer restyle (user, OpenCode reference)**: single-row bar → boxed composer: textarea on top (2 rows), toolbar row below (attach + model picker left, mic + send right) — same pattern as the reference screenshot. Model picker moved from the card header into the composer toolbar (always visible, incl. mobile).

## Module 19 — files changed
- Created: `app/api/stt/route.ts`, `app/api/tts/route.ts`.
- Modified: `lib/harvey-server.ts` (`getSttConfig`/`getTtsConfig`), `lib/harvey-api.ts` (`transcribeAudio`, `synthesizeSpeech`, `takeSentences`), `components/voice/voice-stage.tsx` (full rewrite: real mic pipeline, mock script/timers deleted), `lib/mock/voice.ts` (script + reveal timing deleted; phase types/hints kept), `docs/*`.

## Module 19 — decisions
- Scope (user-picked): **push-to-talk MVP** — Start opens mic → tap mic to record → tap again to send. No VAD/auto-endpointing yet (Module 20 candidate). Mute is real (track enabled + stops a live recording); speaker mute is a real gain node (0/1).
- Pipeline: MediaRecorder (WebM/Opus preferred, MP4/OGG fallback) → `POST /api/stt` (Groq Whisper default; OpenAI-audio-compatible so faster-whisper on the second laptop swaps in via `HARVEY_STT_BASE_URL` only) → same `/api/chat` stream → sentence-split buffer → ElevenLabs TTS per sentence via `/api/tts` → serialized playback queue through one `<audio>` + AnalyserNode. Transcript lines render live (user line after STT, Harvey line grows with tokens).
- Amplitudes: live from mic analyser while listening, playback analyser while speaking, sampled ~10fps into the existing `amplitudes` prop (no 60fps re-renders). Visualizer untouched otherwise.
- Session continuity: voice turns persist into the current chat session (creates one on first turn); history seeds from that session on start, so text↔voice share context. Empty/tiny recordings (<1.5KB) just restart listening instead of burning an STT call.
- Failure UX: no mic → error phase + plain-language notice; STT/TTS unconfigured or down → notice + text-only fallback (turn still completes). Both proxies return clean 503 JSON when keys are unset (verified) — keys are filled by the user in `.env.local` (never via chat).
- Limitation (honest): utterance = one tap-to-tap recording; long monologues produce one big STT request. Hands-free VAD + barge-in are Module 20.

## Module 20 — files changed
- Created: `app/api/health/route.ts`, `docs/openjarvis/config.example.toml`.
- Modified: `lib/harvey-server.ts` (API key optional for loopback), `app/api/chat/route.ts` (conditional Bearer), `components/workspace/settings-workspace.tsx` (Connection tab + status pill), `.env.local` (repointed to `http://127.0.0.1:8000/v1`, local only), `~/.openjarvis/config.toml` (local only: `[engine.vllm]` → ZenModule host, agent default orchestrator + Harvey system_prompt; backup at `config.toml.bak-module20`), `docs/*`.

## Module 20 — decisions
- Architecture (user-picked): dashboard = console, OpenJarvis = agent runtime, ZenModule = cloud model (no local Ollama in this path). Verified chain of custody: dashboard → `/api/chat` → OpenJarvis `serve` (agent `orchestrator`) → engine transport → ZenModule `deepseek-v4.1-flash`.
- Smoke-test findings (this OpenJarvis build, 1.0.5.dev354): (a) server extra wasn't installed — added `fastapi`/`uvicorn`/`python-multipart` into its venv; (b) `EngineConfig` has **no `litellm`/`openai_compat` field**, so custom sections are silently ignored — the registered `vllm` engine is reused as the OpenAI-compatible transport (`normalize_openai_base_url` strips `/v1`); (c) engine key via env `<ENGINE>_API_KEY` (we pass `VLLM_API_KEY` at serve time — loopback serve needs no client key); (d) streaming works **through** the agent (not just non-streaming), format-compatible with our SSE parser (extra telemetry fields ignored safely); (e) orchestrator replies carry severe prompt overhead (~937 prompt tokens for one short turn: tool schemas + prompt registry) — acceptable for the console MVP, watch cost if turns get long.
- Persona: OpenJarvis's `[agent] system_prompt` config did **not** win over its default prompt on this path; our client-sent system prompt (Module 18) does. Leftover cosmetic: models still introduce themselves as "OpenJarvis" first, then Harvey. Fix belongs in OpenJarvis's prompt registry config — noted, not blocking.
- Dashboard changes were minimal by design: API key became optional (loopback), Bearer header conditional, plus `/api/health` (probes upstream `/models`) and a Settings → Connection tab with live status + Re-check. Persona/models picker/sessions/voice all flow through the same proxy unchanged.
- Local-only changes (not committed): OpenJarvis config + `.env.local` repoint. Template packaging: `docs/openjarvis/config.example.toml` documents the wiring for other users; the committed `.env.example` defaults still point at ZenModule-direct (safe default without a local server).

## Module 21 — files changed
- Modified: `components/assistant/assistant-workspace.tsx` (per-message speaker button below the Harvey avatar + playback state machine + markdown-strip for speech), `docs/*`. No server changes — reuses the Module 19 `/api/tts` proxy + `synthesizeSpeech` helper as-is.

## Module 21 — decisions
- Button lives **below the avatar** in the message row (user pick), icon-only Phosphor (`SpeakerHigh` → `CircleNotch` spinner while synthesizing → `Pause` while playing; click toggles stop). Only Harvey messages get it; user/collaborator bubbles unchanged.
- Playback is single-flight: one `Audio` element + object URL at module level in the workspace; starting another message (or switching/deleting sessions, new chat) stops the previous. A token ref guards the race where stop is clicked during synthesis — a late-arriving URL is revoked, never played. Cleanup on unmount revokes the URL.
- Speech text is markdown-stripped first (`stripForSpeech`: fences/links/bold markers removed, list bullets flattened) so ElevenLabs doesn't read `**` aloud; the whole bubble is synthesized in one TTS call (fine for chat-length replies; long replies will just take a moment).
- **ElevenLabs setup (pending user):** `HARVEY_TTS_API_KEY` + `HARVEY_TTS_VOICE_ID` are empty in `.env.local` (base URL + `eleven_flash_v2_5` model already set). Until filled, clicking the button surfaces an honest notice under the composer instead of failing silently — `/api/tts` returns 503 JSON, client shows the "add key + voice ID" hint. Same keys also unlock voice-mode speech (Module 19).
- Accessibility: `aria-pressed` + dynamic `aria-label`/`title` per state (Read aloud / Cancel / Stop).

## Module 22 — files changed
- Created: `app/api/tools/route.ts` (traces proxy → tool chips).
- Modified: `lib/harvey-api.ts` (`fetchHarveyTools`), `lib/mock/assistant.ts` (`Message.tools?`), `lib/chat-sessions.ts` (validate/persist tools), `components/assistant/assistant-workspace.tsx` (fetch after turn + chip render under Harvey bubbles), `docs/*`.

## Module 22 — decisions
- Root finding (user-picked direction, verified in OpenJarvis source `server/routes.py`): the agent stream (`_handle_agent_stream`) intentionally streams **only the final answer** — tool executions never enter the SSE. Raw `tool_calls` deltas only flow on the client-supplied-tools path (`_handle_stream_tools`), which bypasses the agent entirely. So surfacing tool activity from the stream is impossible by design.
- Instead: every turn is recorded as a trace (`GET /v1/traces`, `TraceCollector` wraps agent runs). Trace steps include `tool_call` with `data: {tool, arguments, success, result}` — verified live (calculator turn → `code_interpreter`, `print(17 * 23)`, success). The new `/api/tools?q=` proxy fetches the latest traces, matches by query (last user message), extracts tool steps, and returns `{tool, detail, ok}` chips. Browser never sees the OpenJarvis base URL directly.
- Client: after a successful stream, `fetchHarveyTools(userText)` attaches results to the reply message; persisted in the session (`Message.tools`) and re-validated on load (malformed entries dropped). Render: quiet chip row at the bottom of the Harvey bubble — Wrench icon, mono tool name, one-line argument summary (code/command/query/path…), Check/Warning for success/failure. No tools → nothing rendered.
- Trade-off (honest): activity appears **after** the answer completes, not live during execution — the trace only exists once the turn ends. Live streaming would require patching OpenJarvis's agent stream (out of scope for the console). Match-by-query can theoretically collide if the same prompt is sent twice in a row; latest trace wins, which is the correct one in practice.
- Voice mode turns don't attach chips yet (text chat only) — follow-up if wanted.

## Module 23 — files changed
- Created: `lib/openjarvis-events.ts` (server-only WS relay singleton), `app/api/events/route.ts` (SSE fan-out).
- Modified: `lib/harvey-api.ts` (`subscribeToolActivity` + arg summarizer), `components/assistant/assistant-workspace.tsx` (`LiveTool` state + effect gated on `thinking` + `LiveToolActivity` render), `docs/*`.

## Module 23 — decisions
- User asked for Claude-web-style live activity ("lagi nyari di internet" terlihat real-time). Investigation: OpenJarvis **does** broadcast live events — WebSocket `/v1/agents/events` (`server/ws_bridge.py`, registered in `api_routes.include_all_routes`) forwards `inference_start/end`, `tool_call_start` (`{tool, arguments, agent}`), `tool_call_end` (`{tool, success, latency, result}`) from the EventBus in real time. Verified live with a WS probe during a calculator turn (events arrived mid-turn, before the chat response completed).
- Architecture constraint: the browser only talks to our Next proxy (provider base URL is server-only env; a direct browser WS to loopback would break template users and leak topology). Traces can't do live either (saved at turn end). So the Next server is the relay: one shared WS to `{base}/agents/events` (backoff reconnect, closes when last subscriber leaves) → SSE `/api/events` per browser client (25s heartbeats) → `EventSource` in the workspace.
- UI: while `thinking`, the workspace subscribes and renders `LiveToolActivity` under the typing indicator — spinner (`CircleNotch`) while running, Check/Warning on end, mono tool name + arg summary. Ephemeral by design: cleared when the turn ends; Module 22's trace-based chips remain the persisted record (no double storage).
- Events have no turn correlation id, so the client scopes by the `thinking` window. A concurrent turn on the same server could bleed in — acceptable for a single-user console; persisted chips are still query-matched. Direct cloud providers (no WS endpoint) degrade silently to no live chips.

## Module 24 — files changed
- Created: `lib/workspace-context.ts` (validated task read + snapshot builder, client-safe).
- Modified: `lib/harvey-api.ts` (`context` param on the chat call), `app/api/chat/route.ts` (accept `context`, cap 2000 chars, append to system prompt), `components/assistant/assistant-workspace.tsx` + `components/voice/voice-stage.tsx` (fresh snapshot per turn from `harvey:tasks` + `upcomingSchedule`), `docs/*`.

## Module 24 — decisions
- Problem shape: Tasks live in the browser (`harvey:tasks` localStorage, `Task` = title/project/due/priority/status) and schedule in mock `upcomingSchedule`; the system prompt is built server-side, where neither is reachable. So the client assembles a compact snapshot per turn and the proxy injects it — same trust shape as the rest of the console (data exists server-side only for the duration of the request).
- Snapshot: active tasks only (status ≠ done), priority-sorted (high first, in-progress before todo), capped at 6, plus up to 5 schedule items; done-count noted. Empty → empty string → proxy skips injection (no dead prompt weight). Injected as an explicit "from your data, don't invent beyond this" block appended after the persona prompt — persona builder stays pure.
- Safety: server caps the client-supplied context at 2000 chars (a compact summary is ~600); it's data, not instructions, and the framing tells the model to treat it as the user's actual list rather than obey anything inside it. No new storage: reads use the existing validated `readJson` + shape filter, corrupt entries drop silently.
- Verified A/B via the proxy: with context, Harvey correctly named today's three due tasks (Q3 roadmap 12:00 in-progress/high, design-sync brief 14:00, cookie fix 15:00/high) plus tomorrow's/Friday's; without context he honestly said he can't read Tasks instead of inventing titles. Voice turns send the same snapshot.
- **Revision (user report: "lama doang, nggak ada jawaban")**: proxy path measured healthy (first text ~3s), so the perceived hang is the agent stream sending nothing until the final answer while tool loops run — UI showed only typing dots, and live chips vanished at first token because they were gated on `thinking`. Fix: chips now subscribe for the whole turn (`turnActive`, cleared in `finally` incl. errors) and stay visible during token streaming; a quiet status line ("Harvey lagi mikir…") shows while no tool is running yet. Verified: live events still captured end-to-end after the change.

## Module 16 — files changed
- Created: `app/api/chat/route.ts` (server proxy, SSE pass-through), `lib/harvey-api.ts` (client streamer + system prompt), `components/assistant/markdown-text.tsx` (dependency-free chat markdown renderer).
- Modified: `components/assistant/assistant-workspace.tsx` (`send()` streams via proxy; abort on unmount/new send; error → error entity + bubble message), `lib/mock/assistant.ts` (`mockHarveyReply` deleted), `docs/*`. Local-only: `.env.local` filled with `HARVEY_LLM_*` (key sourced from `~/.config/opencode` zenroute config, never displayed/committed).

## Module 16 — decisions
- Brain: ZenModule gateway (`zenmodule-gw.vercel.app/v1`), model `deepseek-v4.1-flash` — user-picked. Provider swap (OpenRouter / local OpenJarvis `:8000`) is an env change only; proxy path/format-agnostic (OpenAI-compatible). Smoke-tested before UI work: `/models` 200 (9 models), non-stream 200, SSE stream 200. E2E through the proxy confirmed (`proxy online` streamed back).
- Client ignores `reasoning_content` deltas (present in this provider's stream before answer text) — reasoning never leaks into bubbles. Trade-off: perceived TTFT includes reasoning time; acceptable for MVP, revisit if it feels laggy (options: smaller reasoning budget, different model).
- History: full user/harvey turns sent each request (stateless proxy; server has no session store). Collaborator messages excluded from history. Empty answer → friendly fallback line (no more canned mock replies).
- Failure UX: provider/network error → entity `error` (triangle) for 2.4s + bubble explaining the brain is unreachable. No mock fallback (per plan: honest error over fake reply).
- Extras kept in env, unused until Module 17: `HARVEY_STT_*`, `HARVEY_TTS_*` already templated in `.env.example`/`.env.local`.

## Module 14 — files changed
- Created: `app/not-found.tsx` (404, entity error state), `components/not-found-actions.tsx` (client buttons — Phosphor SSR split), `components/shortcut-help.tsx` (dialog + `?` listener mount).
- Modified: `app/layout.tsx` (root `metadata` title template + description, `viewport` themeColor), 8 route `page.tsx` files (per-route `title`), `app/globals.css` (`--font-mono` added to `@theme inline`), `app/(dashboard)/layout.tsx` (mounts `ShortcutHelpMount`), `components/site-header.tsx` (header `left` follows collapse state; `?` help button + dialog; route-aware breadcrumb), `components/assistant/assistant-workspace.tsx` (any-key typing focuses composer), `components/notifications-popover.tsx` (smaller count badge), `lib/navigation.ts` (`breadcrumbForPathname`), `docs/*`.

## Module 14 — decisions
- Titles: root template `%s · J.A.R.V.I.S`, default `J.A.R.V.I.S`; each route sets its short title (Assistant, Voice, Tasks, Connected Apps, Engineering, Memory, Activity, Settings).
- 404 lives at app root (outside the dashboard shell, so no sidebar/topbar — clean centered error page). Buttons split into a client component because the root `not-found` is a Server Component and Phosphor's barrel breaks SSR (same rule as Modules 3/5); initial build failed on exactly this, fixed by the split.
- Shortcut help: dialog mounted in dashboard layout, toggled by `?` outside typing targets; header `?` icon button opens the same dialog. Listed shortcuts are the real ones only: `Ctrl/⌘+K` palette, `Ctrl/⌘+B` sidebar (shadcn built-in), `?` help. (Earlier plan mentioned a `d` theme hotkey — it doesn't exist; dropped from the list.)
- Topbar collapse fix (user): header `left` was `md:left-(--sidebar-width)` — that var stays at expanded width when collapsed to icons, so the bar never slid left. Now inline `left` is always set on desktop: expanded = live `widthPx` (follows drag-resize), collapsed = `3rem` (icon width); mobile clears it (`isMobile` → no inline left, sheet overlay). Transition on `left` preserved.
- `--font-mono` verified broken since Module 0: variable was set on `<html>` but absent from `@theme inline`, so `font-mono` utility didn't resolve to Geist Mono. Added `--font-mono: var(--font-mono)` alongside sans/heading (existing pattern).
- Theme boundary untouched: new colors are only the `themeColor` viewport metas (white/zinc-950), matching the existing light/dark backgrounds.
- **User follow-ups**: (a) Assistant composer auto-focus — plain character keys anywhere on `/assistant` focus the composer and append the char via state (synthetic keydown replay doesn't insert into a controlled textarea, caught in review before shipping); guarded so dialogs/menus/popovers/palette and real fields keep their own typing. (b) Topbar breadcrumb was hardcoded `J.A.R.V.I.S / Workspace` — now derived from `navGroups` via `breadcrumbForPathname` (group → item → sub-segments; longest match wins; last crumb is `aria-current` + foreground). (c) Notification count badge shrunk 16px→14px, nudged outside the bell corner with a 2px ring so it stops covering the icon.

## Module 13 — files changed
- Modified: `app/(dashboard)/page.tsx` (hero-first composition), `components/home/home-sections.tsx` (rewritten: HomeHero, AskJarvis, NeedsAttentionCard; OverviewGrid/CommandCenter/RecentActivity removed), `lib/mock/home.ts` (needsAttention added; overviewCards/recentActivity removed, unused imports pruned), `components/jarvis/jarvis-entity.tsx` (idle eye-tracking), `lib/navigation.ts` (user name), `docs/*`.

## Module 13 — revision (user)
- Idle eyes follow the pointer: rAF-throttled `pointermove` writes transform directly via ref (no re-renders), clamped to ~9% of entity size toward the cursor; active only when `state === "idle"`, face visible (≥48px), fine pointer, and no `prefers-reduced-motion`. Transition class dropped while tracking so movement is direct; per-state wraps unchanged otherwise.
- User renamed everywhere user-visible: greeting → "Azzam", sidebar profile → "Azzam Mozarist" (initials "AM" unchanged). "Alex Morgan"/"Alex" fully gone from rendered HTML (verified by grep on prod output).
- **Revision 2 (user): hero like reference** — centered stage (`min-h-[82svh]` rounded panel) with a drifting radial-gradient glow (`--animate-jarvis-hero`/`jarvis-hero-drift` keyframes, scoped `.jarvis-hero-glow`, reduced-motion guard extended). Entity sits above the greeting (112px, centered). Ask bar restyled as a pill (borderless input + round submit). Attention/Up-next cards overlap the hero's bottom edge by 96px (`-mt-24`) and peek in, then flow normally.
- **Revision 3 (user: "AI slop")**: dropped the centered glow-stage, pill bar, and overlapping peek cards (all removed incl. hero keyframes/token + `.jarvis-hero-glow` guard; verified 0 leftovers in HTML). Home is now left-aligned and plain: entity (112px, hidden <420px) beside the greeting, headline copy from `jarvisStatus.headline` + time subline, state badge; ask bar uses the Assistant composer's `rounded-2xl` tactile pattern with a labeled Ask button; cards sit in a normal grid below. Transparent background stays page-level; the entity's own glow is the only color accent.
- **Revision 4 (user): rev2 layout restored, de-slopped** — user wants the centered stage + peek cards back, but subtler. Gradient is now a single-hue teal wash at 4–14% alpha (was sky/indigo at 20–30%) drifting 16s with opacity breathing 0.5↔0.75; no boxed panel (stage is edge-to-edge, cards peek `-mt-20`). Hero keeps rev3's headline copy. Ask pill gains a mic button → `/assistant/voice` and a round icon submit; chips are lighter (`bg-background/60 backdrop-blur`, rounded-full). Guard for `.jarvis-hero-glow` restored.
- **Revision 5 (user)**: ask bar no longer fully pill — `rounded-2xl` with the Assistant composer tactile shadow (mic + icon submit kept); hero entity enlarged 104→168px; date eyebrow and "All quiet…" headline removed (verified 0 leftovers in HTML), leaving greeting + time subline + state badge only.
- **Revision 6 (user)**: state badge moved off the hero onto the sidebar's Assistant item via shadcn `SidebarMenuBadge` (auto-hidden when collapsed to icons); hero is now entity + greeting + subline only. `Badge` import removed from home-sections.
- **Revision 7 (user)**: state badge deleted entirely (hero + sidebar both clean; `SidebarMenuBadge`/`jarvisStatus` imports removed from sidebar). Hero taller (`92svh`) and card peek shallower (`-mt-10`, 40px vs 80px).

## Module 13 — decisions
- Direction A (user-picked): hero greeting-first — date eyebrow + large greeting + status subline, living `JarvisEntity` idle at 128px (hidden <sm) replaces the ambient visualizer panel.
- Direct ask bar hands off to Assistant via the existing `?q=` seam (Module 4); suggestion chips kept below it. No new behavior, layout only.
- Metric cards retired entirely (user-picked); numbers survive as 3 rows in "Needs attention" (linked to real routes). Recent activity removed from Home — `/activity` page remains the full feed.
- Hero entity at 128px (≥48px face threshold from Module 12) so its eyes show; hidden on <sm where the greeting carries the hero alone.

## Module 12 — files changed
- Modified: `components/jarvis/jarvis-entity.tsx` (v2 blob + face), `app/globals.css` (scoped `--animate-jarvis-morph/-fast/-blink/-gradient-drift` + keyframes; existing tokens untouched), `docs/*`.

## Module 12 — decisions
- Direction B (user-picked): morphing blob + minimal eyes — frog mascot rejected as off-brand (playful pet vs professional partner) and too heavy (Three.js WebGL for a 44px header avatar).
- Blob border-radius morphs continuously in all states (9s loop; thinking 4.5s + existing rotate/scale combo); idle gradient drifts via background-position; state changes blend through 700ms transitions on transform/background/border-radius instead of hard class swaps.
- Face: pill eyes blink (idle/listening/working), glance/squint per state (thinking up-right squint, listening widen+glance, speaking happy arcs, success happy, error down-squint); hidden below 48px so small avatars stay clean silhouettes. Reduced-motion guard from Module 2 covers the new animations.
- **Revision (user): shapes change per state + fix pop on Voice.** Root cause of the voice-stage pop: one element carried both border-radius morph and transform animations (they override each other), so state swaps jumped. v3 separates layers: shape layer = `clip-path` polygons interpolating via 700ms transitions (blob morph loop at idle/speaking; circle listening/success; wide thinking; spinning squircle working; triangle error); motion layer = transforms only; face counter-spins during working. **Revision 2 (user): 16-vertex polygons looked faceted/jaggy vs the smooth border-radius blob** — shapes regenerated as 48 vertices (Catmull-Rom spline + arc-length resample; triangle lightly corner-pressed) in entity + keyframes. Voice session now tours all states (listening→thinking→speaking→working→success→error) via extended script v5–v7.

## Module 11 — files changed
- Modified: `components/assistant/assistant-workspace.tsx` only (+ docs).

## Module 11 — decisions
- Root cause of growing card: height chain was unbounded (`flex-1` + `min-h-[60svh]` under `min-h-svh` inset) — card sized to content. Fix: workspace root gets a definite height (`100svh − 3.5rem topbar − main padding`); card `h-full min-h-0`; ScrollArea `flex-1 min-h-0 overflow-hidden`; composer pinned below.
- Panel toggle (`SidebarSimple` icon — Phosphor has no `PanelRight`): hides aside on desktop, grid collapses to 1 col; persisted `jarvis:assistant-panel-open`; mobile always stacks panel below (toggle hidden <lg). **Revision (user): collapsed by default**, composer hint text removed, composer padding tightened (`p-2.5 lg:p-3`) so the bar sits flush at the card bottom.

## Module 10 — files changed
- Modified (copy only): `assistant-workspace.tsx`, `voice-stage.tsx`, `activity/memory/settings/apps/engineering-workspace.tsx`, `docs/*`. No behavior changes; code comments/`lib/mock` identifiers untouched.

## Module 10 — decisions
- User-visible "mock/prototype/not wired/no provider" copy replaced with plain product statements (e.g. composer hint → "Enter to send…", voice footer → "transcribed live", Apps "For later" card → "How connections work").
- Internal identifiers (`mockJarvisReply`, `mockScript`, comments) intentionally kept — invisible to users.

## Module 8 — files changed
- Created: `lib/local-store.ts` (validated localStorage helpers), `components/notifications-popover.tsx`; shadcn: `dropdown-menu`, `popover`.
- Modified: `components/assistant/assistant-workspace.tsx` (attach menu inserts context chips; mic links to `/assistant/voice`), `components/site-header.tsx` (bell → popover), `components/workspace/tasks-workspace.tsx` + `settings-workspace.tsx` (persisted via local-store), `docs/*`.

## Module 8 — architecture decisions
- Placeholder closure only; no new pages. Attach inserts mock context text into the draft (visible, editable) instead of fake file handling.
- Notifications: popover over the existing activity feed data; unread = last 3 initially, badge count, Mark all read clears locally. Links to full Activity page.
- Persistence: `jarvis:tasks` + `jarvis:settings` keys; reads fall back to mock defaults on corrupt data; writes best-effort (private mode safe). Settings hydrate via lazy initializer (lint rule from Module 1) instead of effect setState.

## Module 7 — files changed
- Created: `lib/mock/commands.ts`, `components/command-palette.tsx`; shadcn: `components/ui/{command,dialog,input-group}.tsx` (cmdk dep).
- Modified: `app/(dashboard)/layout.tsx` (palette mounted), `components/site-header.tsx` (Search enabled → opens palette), `docs/*`.

## Module 7 — architecture decisions
- Palette groups: Navigate (8 routes), Actions (voice session, theme toggle, sidebar toggle), Ask J.A.R.V.I.S (3 prompts → `/assistant?q=`). Theme/sidebar actions are rendered inline (state-dependent labels) and share `remember()` tracking.
- Recents: last 5 run commands in `localStorage` (`jarvis:recent-commands`), deduped, shown first; storage failures swallowed.
- Universal shortcut: `Ctrl/Cmd+K` toggles (skips typing targets via native `keydown` — no conflict with composer); `Ctrl/Cmd+B` sidebar and `d` theme hotkeys pre-existed. Header Search dispatches `jarvis:open-palette` (mounted bridge) instead of prop-drilling through the server layout.
- A11y review: all icon buttons labeled (existing), palette is cmdk (listbox semantics + arrow keys), focus-visible rings from theme, `aria-pressed` on toggles, reduced-motion CSS guard (Module 2), responsive: sidebar sheet on mobile, grids collapse, settings tabs icon-only <sm.

## Module 6 — files changed
- Created: `lib/mock/workspace.ts` (all six pages' typed mock data), `components/workspace/{tasks,apps,engineering,memory,activity,settings}-workspace.tsx`; shadcn: `components/ui/{tabs,switch,checkbox,select,label}.tsx`.
- Modified: the six placeholder `page.tsx` files (now delegate to workspaces), `docs/*`.

## Module 6 — architecture decisions
- All pages: icon-free server `page.tsx` → client workspace (Phosphor rule). One mock module for the whole module; no per-page data files.
- Tasks: local state — checkbox toggles done, status button cycles todo→in-progress→done, filters (All/To do/In progress/Done/High priority), Enter-to-add.
- Connected Apps: clearly badged mock; connect/disconnect flips status + lastSync locally. Google services use Phosphor `GoogleLogo`; GitHub/Spotify use their logo icons.
- Memory: live text search (title+body) + category chips; empty state.
- Settings: shadcn Tabs (Appearance/Personality/Voice/Notifications); theme controls reuse the real `next-themes` toggle; motion/sound switches disabled with honest hints (OS-driven / not wired).
- Runtime-verified all six routes return 200 with content (prod server smoke test).

## Module 5 — files changed
- Created: `lib/mock/voice.ts` (phases, hints, scripted dialogue), `components/voice/voice-stage.tsx`, `app/(dashboard)/assistant/voice/page.tsx`.
- Modified: `docs/*` only. Note: user's Module 4 tweaks were staged by the user and left untouched.

## Module 5 — architecture decisions
- Voice stage is a nested route (`/assistant/voice`), not a dialog — full-page stage reuses dashboard shell; back-link returns to chat.
- Phase machine: idle → (you: listening) → (J.A.R.V.I.S: speaking) → thinking beat → next line → idle. One timeout scheduler drives all reveals; End clears timers and completes partially-shown lines instead of jumping.
- Visualizer consumed as-is (`voice-stage` mode, 36 bars); state comes from `phaseToVisualState`. No mic/Web Audio anywhere; mute toggles are local state only.
- Transcript auto-scrolls via a plain overflow container (not Base UI ScrollArea) to avoid viewport-height measurement quirks inside the staged card.

## Module 4 — files changed
- Created: `lib/mock/assistant.ts`, `components/assistant/assistant-workspace.tsx`, `components/ui/scroll-area.tsx`, `components/ui/textarea.tsx` (shadcn).
- Modified: `app/(dashboard)/assistant/page.tsx` (placeholder → workspace; awaits `searchParams` Promise).

## Module 4 — architecture decisions
- Server page is icon-free (awaits `q`), delegates all interactivity to client `AssistantWorkspace` (Phosphor SSR rule from Module 3).
- `?q=` from Home chips pre-fills the composer; sending appends a mock user message, shows thinking indicator + `thinking` state, then a deterministic cycling mock reply, brief `success`.
- State machine: idle → thinking → (reply) success → idle; header visualizer reflects it (entity hidden, gradient+bars only).
- Collaborator messages reuse Jarvis bubble with Robot avatar; session panel is static mock.

## Module 3 — files changed
- Created: `lib/mock/home.ts` (typed mock data), `components/home/home-sections.tsx` (client sections), `components/ui/badge.tsx` (shadcn).
- Modified: `app/(dashboard)/page.tsx` (Home dashboard replaces placeholder).
- Deleted: `app/(dashboard)/jarvis-identity/page.tsx` (Module 2 review route, removed as planned).

## Module 3 — architecture decisions
- Mock data separated in `lib/mock/home.ts`; UI in `components/home/home-sections.tsx` (`"use client"` because Phosphor's barrel runs `createContext` at module scope and breaks SSR — keep icon-bearing components client-side).
- Greeting computed server-side in `page.tsx` from local hour; page itself imports no icons.
- Command center = two-column card (text + suggestion chips left, ambient visualizer right); suggestion chips link to `/assistant?q=...` for Module 4 to consume.

## Module 2 — files changed
- Created: `components/jarvis/jarvis-entity.tsx`, `components/jarvis/jarvis-visualizer.tsx`, `components/jarvis/jarvis-types.ts`, `app/(dashboard)/jarvis-identity/page.tsx` (temporary review route).
- Modified: `app/globals.css` (appended scoped `@theme inline` Jarvis `--animate-*` tokens + keyframes + reduced-motion guard; existing tokens untouched), `docs/*`.

## Module 2 — architecture decisions
- `JarvisState` (idle/listening/thinking/speaking/working/success/error) shared by entity + visualizer; ambient vs voice-stage modes.
- Deterministic mock amplitudes cycle per bar; optional `amplitudes` prop is the future Web Audio seam. No mic/audio processing.
- Silhouette invariant: rounded-square div; states only change animation class, gradient, glow. `success`/`error` map visualizer bars to idle pattern.
- Reduced motion: CSS media query kills animations inside `.jarvis-visualizer`/`.jarvis-entity`.

## Module 1 — files changed
- Created: `components/app-sidebar.tsx`, `components/site-header.tsx`, `lib/navigation.ts`, `app/(dashboard)/layout.tsx`, `app/(dashboard)/page.tsx` (Home placeholder), `app/(dashboard)/{assistant,tasks,connected-apps,engineering,memory,activity,settings}/page.tsx` (shell placeholders); shadcn: `components/ui/{avatar,card,input,separator,sheet,sidebar,skeleton,tooltip}.tsx`; `hooks/use-mobile.ts`.
- Modified: `app/layout.tsx` (added `TooltipProvider`). Fixed upstream `use-mobile` lint error via `useSyncExternalStore`.

## Module 1 — architecture decisions
- Official shadcn sidebar adapted (Base UI render API, `collapsible="icon"`, cookie-persisted state read server-side in layout); `render={<Link/>}` for nav buttons.
- Nav data centralized in `lib/navigation.ts` (Phosphor `Icon` types, `regular` weight); active state from `usePathname`.
- Tactile detail scoped to components (brand tile inset highlight, placeholder card soft shadow + top-edge highlight); theme tokens untouched.
- Route group `(dashboard)` so Home lives at `/`; all routes real URLs for later modules.

## Module 0 — files changed
- Created: `docs/PROJECT_JOURNAL.md`, `docs/IMPLEMENTATION_PROGRESS.md`, `docs/SESSION_HANDOFF.md`
- Modified/deleted: none.

## Architecture decisions (Module 0)
- Base UI (`@base-ui/react`) primitives via shadcn `base-nova`; add components with `npx shadcn add <name>` per module as needed (sidebar, tooltip, dialog/command, etc.) — don't hand-roll.
- Mock data in `lib/mock/` (or `data/`), typed, separated from UI.
- Routes under App Router `(dashboard)` group with shell layout; Home at `/`.

## OpenJarvis integration plan (agreed, not started)

Decisions (user): Next proxy route for the browser→server hop; OpenJarvis runs on the same machine (loopback-only, no API key); agent `simple` first (chat-only, no tools). Unblocks only after Module 14 approval.

Why it's cheap: OpenJarvis ships an OpenAI-compatible API server (`jarvis serve`, FastAPI/uvicorn) — `POST /v1/chat/completions` (SSE streaming + non-streaming), `GET /v1/models`, `GET /health`; inference engines ollama/vllm/llamacpp/sglang; agent chosen server-side (`simple`/`orchestrator`/`react`), so the frontend never knows. No SDK needed — `fetch` + small SSE parser.

Current seams (verified): single swap point `mockJarvisReply()` (`lib/mock/assistant.ts:77`, called at `assistant-workspace.tsx:217`); visualizer `amplitudes` prop (`jarvis-visualizer.tsx:25`) already accepts real Web Audio values; persistence is localStorage-only (`lib/local-store.ts`); no auth (Module 9 deferred); no `.env` handling yet.

- **Phase 1 — setup + smoke test** (no UI change): user runs `jarvis init` → pull a model → `jarvis serve --port 8000` (uv sync --extra server). Dashboard adds `lib/jarvis-api.ts` (health/models client) + proxy route `/api/chat` forwarding to `JARVIS_API_URL` (default `http://localhost:8000`, server-only env). Verify: health ping + model list through the proxy.
- **Phase 2 — streaming chat**: replace `mockJarvisReply` with streaming `fetch` to the proxy; SSE delta tokens append into the Jarvis bubble live; entity states map thinking → speaking → success/error; server-down shows error state + message (drop mock reply or keep as offline fallback — TBD by user).
- **Phase 3 — voice + later**: real mic via Web Audio → real `amplitudes`; STT (browser SpeechRecognition or local whisper) — heaviest, hence last. Tasks/Memory stay localStorage; backend sync is a separate later phase.

## Known issues / limitations
- Header search/notifications are disabled placeholders (palette lands in Module 7).
- Header is fixed + ChatGPT-style fade on scroll (user-requested fix, pre-Module 5); sidebar brand row pinned to `h-14` to share the header's bottom rule; composer metrics normalized.
- Assistant chat header uses compact `JarvisEntity` (full visualizer's ambient `min-h-40` blew up the row); heading flipped to J.A.R.V.I.S + acronym tagline. All user-visible "Jarvis" renamed to J.A.R.V.I.S (code identifiers unchanged).
- Conversation card fills viewport height (`items-stretch` grid + `min-h-0` chain through inset/main instead of fixed `min-h-[560px]`).
- Sidebar rail: tap toggles, hold-drag resizes expanded width (192–448px, `--sidebar-width` var, persisted via `sidebar_width` cookie; header docks at live width). Mobile sheet untouched.
- Placeholder pages have no content yet (Modules 3–6).
- `--font-mono` variable set on html but no `--font-mono` in `@theme inline` — verify later if mono used.

## Next action
User approval of Module 24 → next candidates: identity cleanup in OpenJarvis prompt config, live voice test once `HARVEY_STT_API_KEY` (Groq) is filled, hands-free VAD, Needs-attention ↔ Tasks live sync. Login (Module 9) remains deferred.
