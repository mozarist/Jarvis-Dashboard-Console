# Session Handoff

## Last session (Module 11 — Assistant layout)
- User approved Module 10. Fixed conversation card height (definite `100svh` calc at workspace root; card `h-full min-h-0`; ScrollArea scrolls internally; composer pinned). Added collapsible Session/Collaborators panel (header toggle, persisted `jarvis:assistant-panel-open`, desktop-only).
- Validation: tsc ✓, eslint ✓, build ✓, runtime `/assistant` 200 with toggle + panel present.

## Current state
- Modules 0–8, 10, 11 implemented; 9 deferred. Module 11 status: done, **user approval pending**.

## Important context that may be lost
- shadcn here uses Base UI, not Radix — check `@base-ui/react` APIs.
- Always read `node_modules/next/dist/docs/` before Next 16 code (breaking changes).
- Theme is user-owned: never redefine tokens/radius/fonts; tactile styling layered via utilities only.

## Next recommended action
On approval: Module 12 — visual identity v2 concept preview (2–3 variants), user picks, then productionize the winner into `JarvisEntity`.

## Open issues
- None blocking. Verify `--font-mono` theme mapping if monospace needed later.
