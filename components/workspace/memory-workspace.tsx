"use client"

import * as React from "react"
import { Brain, MagnifyingGlass } from "@phosphor-icons/react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { memoryEntries, type MemoryCategory } from "@/lib/mock/workspace"
import { cn } from "@/lib/utils"

const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

const categories: ("All" | MemoryCategory)[] = [
  "All",
  "Preference",
  "Project",
  "People",
  "Decision",
  "Reminder",
]

export function MemoryWorkspace() {
  const [query, setQuery] = React.useState("")
  const [category, setCategory] =
    React.useState<(typeof categories)[number]>("All")

  const q = query.trim().toLowerCase()
  const visible = memoryEntries.filter((e) => {
    const inCategory = category === "All" || e.category === category
    const inQuery =
      !q ||
      e.title.toLowerCase().includes(q) ||
      e.body.toLowerCase().includes(q)
    return inCategory && inQuery
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Memory
        </h1>
        <p className="text-sm text-muted-foreground">
          {memoryEntries.length} entries J.A.R.V.I.S remembers (mock)
        </p>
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
              className={cn(tactileCard, "h-full")}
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
                  Saved {entry.saved}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {entry.body}
                </p>
              </CardContent>
            </Card>
          ))}
        </section>
      )}
    </div>
  )
}
