"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { MagnifyingGlass, Moon, Question, Sun } from "@phosphor-icons/react"

import { usePathname } from "next/navigation"

import { openCommandPalette } from "@/components/command-palette"
import { NotificationsPopover } from "@/components/notifications-popover"
import { ShortcutHelpDialog } from "@/components/shortcut-help"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar"
import { breadcrumbForPathname } from "@/lib/navigation"
import { cn } from "@/lib/utils"

export function SiteHeader() {
  const pathname = usePathname()
  const crumbs = breadcrumbForPathname(pathname ?? "/")
  const { resolvedTheme, setTheme } = useTheme()
  const { open, isMobile, widthPx } = useSidebar()
  const isDark = resolvedTheme === "dark"
  const [scrolled, setScrolled] = React.useState(false)
  const [helpOpen, setHelpOpen] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <>
      {/* Fixed topbar — gradient fades in when scrolled (ChatGPT-style),
          bottom border only at the very top edge. */}
      <header
        style={
          isMobile
            ? undefined
            : open
              ? ({ left: widthPx } as React.CSSProperties)
              : ({ left: "3rem" } as React.CSSProperties)
        }
        className={cn(
          "fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-2 border-b px-4 transition-[border-color,background-color,left] duration-200 lg:px-6",
          scrolled
            ? "border-transparent bg-background/70 backdrop-blur-md"
            : "border-border bg-background/80 backdrop-blur-sm"
        )}
      >
        {/* Fade strip below the bar when scrolled — content dissolves into the bar. */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 top-full h-10 bg-gradient-to-b from-background/70 to-transparent transition-opacity duration-200",
            scrolled ? "opacity-100" : "opacity-0"
          )}
        />

        <SidebarTrigger className="-ml-1" />

        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-2 font-heading text-sm text-muted-foreground"
        >
          {crumbs.map((crumb, i) => (
            <span key={`${crumb}-${i}`} className="flex items-center gap-2">
              {i > 0 && (
                <span aria-hidden="true" className="text-muted-foreground/50">
                  /
                </span>
              )}
              <span
                aria-current={i === crumbs.length - 1 ? "page" : undefined}
                className={cn(
                  "truncate",
                  i === crumbs.length - 1 && "text-foreground"
                )}
              >
                {crumb}
              </span>
            </span>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            className="hidden text-muted-foreground shadow-none md:inline-flex"
            aria-label="Open command palette (Ctrl or Command K)"
            onClick={openCommandPalette}
          >
            <MagnifyingGlass weight="regular" />
            <span className="hidden lg:inline">Search</span>
            <kbd className="ml-2 hidden rounded border border-border bg-muted px-1 font-mono text-[10px] lg:inline">
              ⌘K
            </kbd>
          </Button>

          <NotificationsPopover />

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setHelpOpen(true)}
            aria-label="Show keyboard shortcuts (?)"
          >
            <Question weight="regular" />
          </Button>

          <Separator orientation="vertical" className="mx-1 h-5" />

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun weight="regular" /> : <Moon weight="regular" />}
          </Button>
        </div>
      </header>

      {/* Spacer keeps page content below the fixed bar. */}
      <div aria-hidden="true" className="h-14 shrink-0" />

      <ShortcutHelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </>
  )
}
