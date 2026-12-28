/**
 * Shared sidebar width constants.
 * MUST stay importable from server components — do not add "use client"
 * or import client-only modules here. (Calling a client-module export
 * from a Server Component throws at runtime in Next.js RSC.)
 */
export const SIDEBAR_MIN_WIDTH_PX = 192 // 12rem
export const SIDEBAR_MAX_WIDTH_PX = 448 // 28rem
export const SIDEBAR_DEFAULT_WIDTH_PX = 256 // 16rem
export const SIDEBAR_DRAG_THRESHOLD_PX = 4
export const SIDEBAR_WIDTH_COOKIE_NAME = "sidebar_width"

export function clampSidebarWidth(px: number) {
  return Math.min(
    SIDEBAR_MAX_WIDTH_PX,
    Math.max(SIDEBAR_MIN_WIDTH_PX, Math.round(px))
  )
}
