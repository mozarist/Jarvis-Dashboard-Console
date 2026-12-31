# JARVIS Personal Workspace Kit — H.A.R.V.E.Y

**Helpful Ally Resolving Various Everyday Yikes** — a personal AI workspace
that lives in your browser: chat, voice, tasks, memory, and a calm dashboard
over all of it. One user, one workspace, no account, no cloud lock-in by
default. Your data stays in your browser (`localStorage`); the LLM, speech,
and tool calls go out through server-side proxy routes you configure with
your own keys.

> The name is a joke. The work ethic is not.

Named after the idea everyone recognizes — JARVIS, the helpful ally in your
workspace — but the assistant inside is my own take: H.A.R.V.E.Y, with his
own personality (see [`HARVEY.md`](HARVEY.md)). The brain running it is
[OpenJarvis](https://github.com/open-jarvis/OpenJarvis) from Stanford; this
repo is the personal-workspace kit that sits in front of it. Credits and
full attribution below.

## What it is

- **Assistant** — streaming chat with per-session history, model picker
  (server-enforced allowlist), read-aloud, and live tool-activity chips.
  Every turn injects a compact workspace snapshot (active tasks, today's
  schedule, remembered facts) into the prompt server-side.
- **Voice mode** — talk to H.A.R.V.E.Y. through an animated visualizer:
  speech-to-text in, streaming reply, sentence-by-sentence TTS out.
- **Tasks** — a kanban board (phase-colored cards, pointer drag with clone
  and edge auto-scroll, one-click quick add, detail drawer with due dates,
  priority, subtasks). Home stays in sync with the same store.
- **Memory** — real persisted memory (manual CRUD, search, categories).
  Save facts yourself, tap **"Ingat ini"** on any chat bubble, or let the
  auto-extract pass a cheap completion over each finished turn and pull out
  durable facts (deduped by title). The newest entries ride along in every
  turn's prompt.
- **Character** — H.A.R.V.E.Y. has a voice: competent, dry, understated.
  Says "sir" in English, "bos" in Indonesian. Pushes back, deflates inflated
  numbers, admits "I don't know" instead of guessing. The canonical spec is
  [`lib/character.ts`](lib/character.ts), mirrored for humans in
  [`HARVEY.md`](HARVEY.md).
- **Home / Activity / Settings** — day overview, activity feed, and a
  connection panel (brain + voice status). Connected Apps and Engineering
  pages are present as UI; their backends are still planned.

## Architecture

```
Browser (Next.js client)                Server (route handlers only)
─────────────────────────               ─────────────────────────────────
Assistant / Voice UI        ──POST──▶   /api/chat        streaming LLM proxy
Tasks, Memory, chats        ──POST──▶   /api/memory/extract  fact extraction
  (localStorage)                        /api/models      model allowlist
                                        /api/stt, /api/tts  speech proxies
                                        /api/tools       tool-activity lookup
                                        /api/events      live event relay (SSE)
                                        /api/health      brain + voice status
```

All provider config is **server-only env** (`HARVEY_LLM_*`, `HARVEY_STT_*`,
`HARVEY_TTS_*`, `HARVEY_USER_*`). The browser never sees a key, and the
client-sent `model` is honored only if it's on the server allowlist — this
template can't be turned into someone else's open billing proxy.

The LLM endpoint just needs to be OpenAI-compatible. The original setup ran
against a local OpenJarvis server (`http://127.0.0.1:8000/v1`); OpenRouter
or any compatible gateway works the same way.

## Credits and inspiration

- **H.A.R.V.E.Y is a persona, not a clone.** The name is a deliberate
  successor to J.A.R.V.I.S. (Marvel's fictional assistant): same
  helpful-ally-in-your-workspace idea, own character, own acronym
  (Helpful Ally Resolving Various Everyday Yikes). The repo keeps "jarvis"
  in its name because that's the idea everyone recognizes — the product
  inside is H.A.R.V.E.Y. No Marvel assets, names, or likenesses are used.
- **The brain layer is OpenJarvis.** Chat, agent runs, tool traces, and the
  live-events stream come from a local OpenJarvis server speaking the
  OpenAI-compatible API (`jarvis serve`). This dashboard is the console in
  front of it: it proxies chat/models/health, relays agent events over
  SSE, and looks up tool activity from OpenJarvis traces. Point
  `HARVEY_LLM_BASE_URL` at any compatible endpoint (OpenRouter, your own
  gateway) and the dashboard works without OpenJarvis at all — wiring
  notes live in [`docs/openjarvis/config.example.toml`](docs/openjarvis/config.example.toml).
  - Upstream: [open-jarvis/OpenJarvis](https://github.com/open-jarvis/OpenJarvis)
    (Apache License 2.0) — "Personal AI, on personal devices".
  - Research: Jon Saad-Falcon et al., Stanford Hazy Research / Scaling
    Intelligence Lab — [project page](https://openjarvis.stanford.edu/),
    [Scaling Intelligence Lab blog](https://scalingintelligence.stanford.edu/blogs/openjarvis/),
    [arXiv:2605.17172](https://arxiv.org/abs/2605.17172), and part of the
    [Intelligence Per Watt](https://intelligence-per-watt.ai/) initiative.
- **Built on:** Next.js, React, Tailwind CSS, shadcn/ui (Base UI), and
  Phosphor icons — see `package.json`. Groq Whisper and ElevenLabs are the
  default speech providers, both swappable via env.

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in your own keys — never commit .env.local
npm run dev                  # http://localhost:3000
```

Scripts: `npm run dev`, `npm run build`, `npm run lint`,
`npm run typecheck`, `npm run format`.

### Environment

| Variable                                                                                     | What it does                                                          |
| -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `HARVEY_USER_NAME` / `HARVEY_USER_ROLE`                                                      | Sidebar identity (defaults to a generic placeholder)                  |
| `HARVEY_LLM_BASE_URL` / `HARVEY_LLM_API_KEY` / `HARVEY_LLM_MODEL`                            | Chat brain (OpenAI-compatible)                                        |
| `HARVEY_LLM_MODELS`                                                                          | Comma-separated model allowlist for the picker (empty = default only) |
| `HARVEY_STT_BASE_URL` / `HARVEY_STT_API_KEY` / `HARVEY_STT_MODEL`                            | Voice input (default Groq Whisper)                                    |
| `HARVEY_TTS_BASE_URL` / `HARVEY_TTS_API_KEY` / `HARVEY_TTS_VOICE_ID` / `HARVEY_TTS_MODEL_ID` | Voice output (ElevenLabs)                                             |

Missing STT/TTS keys degrade gracefully: voice input/output just stay
text-only until configured.

## Tech stack

- **Next.js 16** (App Router) + **React 19**, **Tailwind CSS v4**
- **shadcn/ui** (Base UI primitives, `base-nova` style)
- **Phosphor icons** only, `next-themes` for light/dark
- No database: tasks, memory, and chat sessions persist in the browser via
  validated local-storage helpers (`lib/local-store.ts`)

## Project docs

- [`HARVEY.md`](HARVEY.md) — character spec (also the live system prompt).
- [`docs/IMPLEMENTATION_PROGRESS.md`](docs/IMPLEMENTATION_PROGRESS.md) —
  module-by-module build log (0–27).
- [`docs/SESSION_HANDOFF.md`](docs/SESSION_HANDOFF.md) — current state, boot
  sequence, and open issues.

## Status

Personal project, built incrementally in approval-gated modules. Core loop
(chat, voice, tasks, memory, character) works against a local or hosted
OpenAI-compatible brain. Queued next: Connected Apps integrations and Harvey
tool access (acting on the workspace from chat). Login/multi-user is
deliberately out of scope — this is one person's workspace, not a SaaS.

## License

Personal-use license — see [`LICENSE`](LICENSE). Clone it, run it on your
own setup, wire it to your own brain. Just don't resell it, don't claim it
as your own, and keep your keys in `.env.local`. The OpenJarvis upstream
stays Apache-2.0 under its own terms.
