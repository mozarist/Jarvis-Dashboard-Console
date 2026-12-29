"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import {
  Command as CommandIcon,
  Moon,
  SidebarSimple,
  Sun,
} from "@phosphor-icons/react"

import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { useSidebar } from "@/components/ui/sidebar"
import {
  LEGACY_RECENT_COMMANDS_KEY,
  MAX_RECENT_COMMANDS,
  RECENT_COMMANDS_KEY,
  paletteCommands,
  type CommandItem as PaletteItem,
} from "@/lib/mock/commands"

const groups = ["Navigate", "Actions", "Ask H.A.R.V.E.Y"] as const

export function CommandPalette() {
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const { toggleSidebar } = useSidebar()
  const [open, setOpen] = React.useState(false)
  const [recentIds, setRecentIds] = React.useState<string[]>(() => {
    try {
      const raw =
        window.localStorage.getItem(RECENT_COMMANDS_KEY) ??
        window.localStorage.getItem(LEGACY_RECENT_COMMANDS_KEY)
      const parsed = raw ? (JSON.parse(raw) as unknown) : []
      return Array.isArray(parsed)
        ? parsed
            .filter((x): x is string => typeof x === "string")
            .slice(0, MAX_RECENT_COMMANDS)
        : []
    } catch {
      return []
    }
  })

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key.toLowerCase() === "k" &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey
      ) {
        event.preventDefault()
        setOpen((v) => !v)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const remember = React.useCallback((id: string) => {
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(
        0,
        MAX_RECENT_COMMANDS
      )
      try {
        window.localStorage.setItem(RECENT_COMMANDS_KEY, JSON.stringify(next))
      } catch {
        // storage unavailable (private mode) — recents just won't persist
      }
      return next
    })
  }, [])

  function run(item: PaletteItem) {
    remember(item.id)
    setOpen(false)
    const { action } = item
    if (action.kind === "navigate") router.push(action.url)
    else if (action.kind === "ask")
      router.push(`/assistant?q=${encodeURIComponent(action.prompt)}`)
    else if (action.kind === "toggle-theme")
      setTheme(resolvedTheme === "dark" ? "light" : "dark")
    else if (action.kind === "toggle-sidebar") toggleSidebar()
  }

  const recentItems = recentIds
    .map((id) => paletteCommands.find((c) => c.id === id))
    .filter((c): c is PaletteItem => Boolean(c))

  return (
    <>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <Command label="Command palette">
          <CommandInput placeholder="Search pages, actions, or ask H.A.R.V.E.Y…" />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>

            {recentItems.length > 0 && (
              <>
                <CommandGroup heading="Recent">
                  {recentItems.map((item) => {
                    const Icon = item.icon
                    return (
                      <CommandItem
                        key={`recent-${item.id}`}
                        value={item.label}
                        keywords={item.keywords?.split(" ")}
                        onSelect={() => run(item)}
                      >
                        <Icon weight="regular" />
                        {item.label}
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
                <CommandSeparator />
              </>
            )}

            {groups.map((group) => (
              <CommandGroup key={group} heading={group}>
                {paletteCommands
                  .filter((c) => c.group === group)
                  .map((item) => {
                    const Icon = item.icon
                    return (
                      <CommandItem
                        key={item.id}
                        value={item.label}
                        keywords={item.keywords?.split(" ")}
                        onSelect={() => run(item)}
                      >
                        <Icon weight="regular" />
                        {item.label}
                      </CommandItem>
                    )
                  })}
                {group === "Actions" && (
                  <>
                    <CommandItem
                      value={
                        resolvedTheme === "dark"
                          ? "Switch to light theme"
                          : "Switch to dark theme"
                      }
                      keywords={["theme", "appearance", "dark", "light"]}
                      onSelect={() =>
                        run({
                          id: "act-theme",
                          group: "Actions",
                          label: "Toggle theme",
                          icon: resolvedTheme === "dark" ? Sun : Moon,
                          action: { kind: "toggle-theme" },
                        })
                      }
                    >
                      {resolvedTheme === "dark" ? (
                        <Sun weight="regular" />
                      ) : (
                        <Moon weight="regular" />
                      )}
                      {resolvedTheme === "dark"
                        ? "Switch to light theme"
                        : "Switch to dark theme"}
                    </CommandItem>
                    <CommandItem
                      value="Toggle sidebar"
                      keywords={["sidebar", "collapse", "expand", "navigation"]}
                      onSelect={() =>
                        run({
                          id: "act-sidebar",
                          group: "Actions",
                          label: "Toggle sidebar",
                          icon: SidebarSimple,
                          action: { kind: "toggle-sidebar" },
                        })
                      }
                    >
                      <SidebarSimple weight="regular" />
                      Toggle sidebar
                    </CommandItem>
                  </>
                )}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>

      {/* Expose a trigger for the header search-wrap via a tiny global hook.
          The header button dispatches this event; we listen once here. */}
      <PaletteBridge onOpen={() => setOpen(true)} />
    </>
  )
}

function PaletteBridge({ onOpen }: { onOpen: () => void }) {
  React.useEffect(() => {
    const handler = () => onOpen()
    window.addEventListener("harvey:open-palette", handler)
    return () => window.removeEventListener("harvey:open-palette", handler)
  }, [onOpen])
  return null
}

export function openCommandPalette() {
  window.dispatchEvent(new CustomEvent("harvey:open-palette"))
}

export const paletteHintIcon = CommandIcon
