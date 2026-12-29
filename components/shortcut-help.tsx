"use client"

import * as React from "react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

const shortcuts = [
  { keys: "Ctrl / ⌘ + K", action: "Open command palette" },
  { keys: "Ctrl / ⌘ + B", action: "Toggle sidebar" },
  { keys: "Ctrl / ⌘ + Shift + O", action: "New chat (in Assistant)" },
  { keys: "?", action: "Show keyboard shortcuts" },
] as const

export function ShortcutHelpDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            Quick ways to move around H.A.R.V.E.Y without the mouse.
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-2">
          {shortcuts.map((s) => (
            <li
              key={s.keys}
              className="flex items-center justify-between gap-4"
            >
              <span className="text-sm text-muted-foreground">{s.action}</span>
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                {s.keys}
              </kbd>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}

/** Listens for `?` (when not typing) and toggles the help dialog. */
export function ShortcutHelpMount() {
  const [open, setOpen] = React.useState(false)

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "?") return
      const t = e.target as HTMLElement | null
      const tag = t?.tagName
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        t?.isContentEditable
      ) {
        return
      }
      e.preventDefault()
      setOpen((v) => !v)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return <ShortcutHelpDialog open={open} onOpenChange={setOpen} />
}
