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
| 14 | Polish | Done — pending user approval |

**Current module:** 14 (awaiting approval). **Approved modules:** 0–8, 10–13. **Skipped:** 9 (Login & Profile, user-deferred). **Pending user feedback:** review polish (404, titles, `?` help, topbar collapse fix); then Module 15 (attention↔tasks sync) or integration prep.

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

## Known issues / limitations
- Header search/notifications are disabled placeholders (palette lands in Module 7).
- Header is fixed + ChatGPT-style fade on scroll (user-requested fix, pre-Module 5); sidebar brand row pinned to `h-14` to share the header's bottom rule; composer metrics normalized.
- Assistant chat header uses compact `JarvisEntity` (full visualizer's ambient `min-h-40` blew up the row); heading flipped to J.A.R.V.I.S + acronym tagline. All user-visible "Jarvis" renamed to J.A.R.V.I.S (code identifiers unchanged).
- Conversation card fills viewport height (`items-stretch` grid + `min-h-0` chain through inset/main instead of fixed `min-h-[560px]`).
- Sidebar rail: tap toggles, hold-drag resizes expanded width (192–448px, `--sidebar-width` var, persisted via `sidebar_width` cookie; header docks at live width). Mobile sheet untouched.
- Placeholder pages have no content yet (Modules 3–6).
- `--font-mono` variable set on html but no `--font-mono` in `@theme inline` — verify later if mono used.

## Next action
User approval of Module 14 → Module 15 (Needs attention ↔ Tasks live sync) or OpenJarvis integration prep discussion. Login (Module 9) remains deferred.
