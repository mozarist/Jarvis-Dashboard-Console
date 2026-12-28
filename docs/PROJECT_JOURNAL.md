# Jarvis — Project Journal

Long-term source of truth. Update when a decision is approved. Code is source of truth for implementation status; this file preserves decisions/context.

## Product vision
Jarvis is a personal AI workspace = AI assistant + productivity workspace + conversational collaboration + future engineering assistant, with a personalized abstract visual identity. Feels like an intelligent digital partner during work/brainstorming/engineering/planning, not a generic chatbot dashboard.
References (not templates): OpenCode Console (tactile matte), Linear (clean productivity), Claude (focused conversation).

## Approved design direction
- Matte tactile UI (NOT neumorphism, NOT glassmorphism): solid token surfaces, subtle borders, very soft ambient shadows for hierarchy only, extremely subtle top-edge highlights, no shadow on everything.
- Buttons: distinct default/hover/active/disabled/focus; slight elevation default, increase on hover, pressed/recessed on active; fast short transitions, no exaggerated movement.
- Inputs: subtle recessed, clear focus. Popovers/dialogs/dropdowns: consistent elevation hierarchy.
- Micro-interactions: slight hover elevation, pressed states, short transitions. Avoid bounce, excessive scaling, parallax, constant motion, animated borders.
- Jarvis entity: abstract rounded-square geometric entity, minimal/soft/organic/expressive, recognizable at all sizes, alive via subtle movement/gradient/deformation. No human/robot/cartoon/generic AI logo. States: idle, listening, thinking, speaking, working, success, error.
- Visualizer: hybrid fluid organic gradients + audio-reactive waveform, gentle glow. Modes: ambient (Home/Assistant, subtle, behind entity) and voice-stage (large, central). States idle/listening/thinking/speaking/working. Mock deterministic amplitudes for prototype; API-ready for future Web Audio; respect prefers-reduced-motion; no mic access.
- Use official shadcn dashboard patterns (sidebar, header, breadcrumbs, card grids, tables/lists, tabs/dialogs/dropdowns/popovers/command) as layout foundation; adapt, never copy demo literally.

## Hard constraints (user-approved, explicit)
- Approval-based workflow: one module at a time, stop + report (exact format §11 of brief), wait for explicit approval. Silence ≠ approval.
- Preserve existing theme/tokens/radius/typography/dark-light behavior. Never redefine palette or hardcode hex for ordinary UI. Custom gradients only scoped to entity/visualizer.
- Phosphor Icons only (`@phosphor-icons/react`), consistent weight (regular/light preferred). No Lucide, no mixing.
- No external backends/APIs/keys/DB/auth. All data mock, local React state. Modular, separation of mock data and UI.
- `docs/IMPLEMENTATION_PROGRESS.md` + `docs/SESSION_HANDOFF.md` kept in sync after each approved module.

## Existing project architecture (verified Module 0, 2026-12-28)
- Next.js 16.5.3 (App Router), React 19.3.1, TypeScript strict, Tailwind CSS v4 (`@tailwindcss/postcss`), path alias `@/*`.
- shadcn/ui: style `base-nova`, baseColor neutral, CSS variables, iconLibrary phosphor (`components.json`). Primitives built on `@base-ui/react` ^1.10 (NOT Radix). Only `button` installed so far.
- `cn` from `cn` package re-exported at `lib/utils.ts:1` (components also import `cn` directly — follow surrounding code; prefer `@/lib/utils`).
- Theme: `next-themes` (class, system default, `d` hotkey in `components/theme-provider.tsx`). Fonts: Geist (sans), Geist Mono, Merriweather (--font-heading) in `app/layout.tsx`. Radius `--radius: 0.45rem`.
- Animation: `tw-animate-css` only. No framer-motion/motion installed.
- Routes: single `app/page.tsx` starter. No sidebar/layout shell, no data layer, no state lib.

## Design tokens (actual, in `app/globals.css`)
Light + `.dark` variants exist for: background, foreground, card(+fg), popover(+fg), primary(+fg), secondary(+fg), muted(+fg), accent(+fg), destructive, border, input, ring, chart-1..5 (teal scale), sidebar(+fg,primary,accent,border,ring). Radius scale 0.6x–2.6x. Base layer applies border-border/ring globally. `button.tsx` uses tokens + `active:translate-y-px` (keep tactile precedent).

## Component conventions
- Server Components by default; `"use client"` only where interactive (`theme-provider.tsx`).
- `data-slot` attributes on primitives; CVA variants in `components/ui/button.tsx`.
- Prettier with `prettier-plugin-tailwindcss`. ESLint: next core-web-vitals + typescript.

## Reporting rules (user-mandated, added 2026-12-28)
- Every module report MUST include a ready-to-copy git commit message matching the actual diff of that module.
- NEVER run `git commit`, `git add`, or `git push` — the user copies the message and commits/pushes themselves.
- Commit message covers all uncommitted changes belonging to the report (code + docs).

## Lessons / notes
- Next 16 has breaking changes vs training data — always check `node_modules/next/dist/docs/` before writing code (per `AGENTS.md`).
- shadcn here = Base UI primitives; check `@base-ui/react` API, not Radix docs.
- Module 1 (approved): official shadcn sidebar w/ `collapsible="icon"` + cookie state; upstream `use-mobile` needed `useSyncExternalStore` fix for the new eslint rule — prefer that pattern for media-query hooks.
- Module 2: Jarvis identity = rounded-square silhouette; states change only motion/gradient/glow. Tailwind v4 animations defined as `--animate-*` tokens + `@keyframes` inside `@theme inline` in `globals.css`; custom hues scoped to entity/visualizer only. Visualizer amplitudes are deterministic mock; `amplitudes` prop is the Web Audio seam.
- Module 3 (Home): mock data lives in `lib/mock/` (typed, UI-free-of-data). **Hard rule:** `@phosphor-icons/react` barrel executes `createContext` at module scope → importing it in a Server Component fails SSR with `createContext is not a function`. Rule: any component file importing Phosphor must be `"use client"`; pages/layouts stay icon-free and delegate to client sections.
- Module 4 (Assistant): Next 16 `searchParams` is a Promise — await it in the server page. Jarvis state flow for chat: idle → thinking → success → idle; deterministic mock replies cycle by turn (no LLM). Home `?q=` handoff pre-fills composer.
- Naming (user, 2026-12-28): user-visible brand is **J.A.R.V.I.S** = *Just A Rather Very Intelligent System* (tagline in sidebar brand + Assistant header). Code identifiers (`JarvisEntity`, etc.) intentionally unchanged.
- **RSC rule (bug found 2026-12-28):** never call an exported function from a `"use client"` module inside a Server Component — throws `Attempted to call X() from the server but X is on the client` and 500s every route under that layout. Shared constants/helpers both sides need go in a neutral module (e.g. `lib/sidebar-width.ts`) with no client directive. `next build` does NOT catch this (dynamic routes aren't prerendered) — verify with a real dev/prod request.
- Shell (user fixes): fixed topbar w/ scroll fade; sidebar rail tap=toggle / drag=resize (192–448px, cookie-persisted); full-height pages need `min-h-0` chain (inset → main → page root) or content won't stretch.
- Routes live in `app/(dashboard)/` group; Home is that group's `page.tsx` (`/`). Nav metadata centralized in `lib/navigation.ts`.
