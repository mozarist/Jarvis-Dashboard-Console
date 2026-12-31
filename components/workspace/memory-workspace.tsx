"use client"

import * as React from "react"
import {
  Brain,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Trash,
} from "@phosphor-icons/react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  MEMORY_CATEGORIES,
  formatSaved,
  makeEntry,
  readMemory,
  writeMemory,
  type MemoryCategory,
  type MemoryEntry,
} from "@/lib/memory"
import { cn } from "@/lib/utils"

const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

const categories: ("All" | MemoryCategory)[] = ["All", ...MEMORY_CATEGORIES]

const sourceLabel: Record<MemoryEntry["source"], string> = {
  manual: "Manual",
  auto: "Otomatis",
  seed: "Contoh awal",
}

export function MemoryWorkspace() {
  const [entries, setEntries] = React.useState<MemoryEntry[]>(() =>
    readMemory()
  )
  const [query, setQuery] = React.useState("")
  const [category, setCategory] =
    React.useState<(typeof categories)[number]>("All")

  // Add/edit dialog state. editingId null = create mode.
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [draftTitle, setDraftTitle] = React.useState("")
  const [draftBody, setDraftBody] = React.useState("")
  const [draftCategory, setDraftCategory] =
    React.useState<MemoryCategory>("Preference")

  function persist(next: MemoryEntry[]) {
    setEntries(next)
    writeMemory(next)
  }

  function openCreate() {
    setEditingId(null)
    setDraftTitle("")
    setDraftBody("")
    setDraftCategory("Preference")
    setDialogOpen(true)
  }

  function openEdit(entry: MemoryEntry) {
    setEditingId(entry.id)
    setDraftTitle(entry.title)
    setDraftBody(entry.body)
    setDraftCategory(entry.category)
    setDialogOpen(true)
  }

  function save() {
    const title = draftTitle.trim()
    const body = draftBody.trim()
    if (!title || !body) return
    if (editingId) {
      persist(
        entries.map((e) =>
          e.id === editingId
            ? { ...e, title, body, category: draftCategory }
            : e
        )
      )
    } else {
      persist([
        makeEntry({ title, body, category: draftCategory, source: "manual" }),
        ...entries,
      ])
    }
    setDialogOpen(false)
  }

  function remove(id: string) {
    persist(entries.filter((e) => e.id !== id))
  }

  const q = query.trim().toLowerCase()
  const visible = entries
    .filter((e) => {
      const inCategory = category === "All" || e.category === category
      const inQuery =
        !q ||
        e.title.toLowerCase().includes(q) ||
        e.body.toLowerCase().includes(q)
      return inCategory && inQuery
    })
    .sort((a, b) => b.savedAt - a.savedAt)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Memory
          </h1>
          <p className="text-sm text-muted-foreground">
            {entries.length} entries H.A.R.V.E.Y remembers — manual dan otomatis
            dari chat
          </p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus weight="regular" />
          New memory
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <MagnifyingGlass
            weight="regular"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search memory…"
            aria-label="Search memory"
            className="pl-9 shadow-[inset_0_1px_2px_0_rgb(0_0_0/0.04)]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <Button
              key={c}
              size="sm"
              variant={category === c ? "default" : "outline"}
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
            >
              {c}
            </Button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <Card className={tactileCard}>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <div className="flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Brain weight="regular" className="size-5" />
            </div>
            <p className="text-sm font-medium">No memories match</p>
            <p className="text-sm text-muted-foreground">
              Try a different search or category.
            </p>
          </CardContent>
        </Card>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((entry) => (
            <Card
              key={entry.id}
              size="sm"
              className={cn(tactileCard, "group h-full")}
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="font-heading text-sm leading-snug">
                    {entry.title}
                  </CardTitle>
                  <Badge variant="secondary" className="shrink-0">
                    {entry.category}
                  </Badge>
                </div>
                <CardDescription className="text-xs">
                  Saved {formatSaved(entry.savedAt)} ·{" "}
                  {sourceLabel[entry.source]}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {entry.body}
                </p>
                <div className="mt-3 flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => openEdit(entry)}
                    aria-label={`Edit "${entry.title}"`}
                    className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground"
                  >
                    <PencilSimple weight="regular" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Delete "${entry.title}"`}
                          className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive"
                        />
                      }
                    >
                      <Trash weight="regular" />
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this memory?</AlertDialogTitle>
                        <AlertDialogDescription>
                          “{entry.title}” will be permanently removed from
                          Harvey&apos;s memory.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          onClick={() => remove(entry.id)}
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit memory" : "New memory"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Perubahan langsung tersimpan."
                : "Satu fakta yang mau Harvey ingat."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mem-title">Title</Label>
              <Input
                id="mem-title"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="e.g. Focus blocks after 18:00"
                autoFocus
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mem-body">Detail</Label>
              <Textarea
                id="mem-body"
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                placeholder="Satu-dua kalimat yang jelas…"
                rows={3}
                className="resize-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Kategori</Label>
              <Select
                value={draftCategory}
                onValueChange={(v) =>
                  v && setDraftCategory(v as MemoryCategory)
                }
              >
                <SelectTrigger aria-label="Kategori" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MEMORY_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={save}
              disabled={!draftTitle.trim() || !draftBody.trim()}
            >
              {editingId ? "Save" : "Add memory"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
