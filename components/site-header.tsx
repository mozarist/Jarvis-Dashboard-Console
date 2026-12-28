"use client"

import { useTheme } from "next-themes"
import { Bell, MagnifyingGlass, Moon, Sun } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

export function SiteHeader() {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === "dark"

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/80 px-4 backdrop-blur-sm lg:px-6">
      <SidebarTrigger className="-ml-1" />

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">Jarvis</span>
        <span aria-hidden="true" className="text-muted-foreground/50">
          /
        </span>
        <span>Workspace</span>
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          className="hidden text-muted-foreground shadow-none md:inline-flex"
          aria-label="Search (coming in Module 7)"
          disabled
        >
          <MagnifyingGlass weight="regular" />
          <span className="hidden lg:inline">Search</span>
          <kbd className="ml-2 hidden rounded border border-border bg-muted px-1 font-mono text-[10px] lg:inline">
            ⌘K
          </kbd>
        </Button>

        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Notifications"
          disabled
        >
          <Bell weight="regular" />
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
  )
}
