"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Clock, Microphone } from "@phosphor-icons/react"

import { HarveyEntity } from "@/components/harvey/harvey-entity"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  harveyStatus,
  harveySuggestions,
  needsAttention,
  upcomingSchedule,
  type AttentionItem,
  type ScheduleItem,
} from "@/lib/mock/home"
import { dueBucket } from "@/lib/task-dates"
import { readTasks } from "@/lib/workspace-context"
import { cn } from "@/lib/utils"

/** Shared tactile card surface (matches shell placeholders). */
export const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

/** Hero greeting block (centered): big living entity + greeting + subline.
 *  The state badge lives on the sidebar's Assistant item instead. */
export function HomeHero({ greeting, sub }: { greeting: string; sub: string }) {
  return (
    <section
      aria-label="Greeting"
      className="flex flex-col items-center gap-5 text-center"
    >
      <HarveyEntity state={harveyStatus.state} size={168} />
      <div className="flex flex-col items-center gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance lg:text-5xl">
          {greeting}
        </h1>
        <p className="text-sm text-muted-foreground">{sub}</p>
      </div>
    </section>
  )
}

/** Direct ask bar: typing here hands off to Assistant via `?q=` (Module 4 seam). */
export function AskHarvey() {
  const router = useRouter()
  const [value, setValue] = React.useState("")

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const q = value.trim()
    if (!q) return
    router.push(`/assistant?q=${encodeURIComponent(q)}`)
  }

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <form
        onSubmit={submit}
        role="search"
        className="flex w-full items-center gap-2 rounded-2xl border border-border bg-card p-1.5 shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"
      >
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ask H.A.R.V.E.Y anything…"
          aria-label="Ask H.A.R.V.E.Y"
          className="flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0"
        />
        <Button
          variant="ghost"
          size="icon"
          aria-label="Talk to H.A.R.V.E.Y"
          className="text-muted-foreground hover:text-foreground"
          render={<Link href="/assistant/voice" />}
        >
          <Microphone weight="regular" />
        </Button>
        <Button type="submit" size="icon" aria-label="Ask">
          <ArrowRight weight="regular" />
        </Button>
      </form>

      <div className="flex flex-wrap justify-center gap-2">
        {harveySuggestions.map((s) => {
          const Icon = s.icon
          return (
            <Button
              key={s.label}
              variant="outline"
              size="sm"
              className="justify-start rounded-full bg-background/60 shadow-none backdrop-blur"
              render={
                <Link href={`/assistant?q=${encodeURIComponent(s.prompt)}`} />
              }
            >
              <Icon weight="regular" />
              {s.label}
            </Button>
          )
        })}
      </div>
    </div>
  )
}

export function AttentionRow({ item }: { item: AttentionItem }) {
  const Icon = item.icon
  return (
    <li>
      <Link
        href={item.href}
        className="group flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted/60"
      >
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Icon weight="regular" className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{item.title}</p>
          <p className="truncate text-xs text-muted-foreground">{item.meta}</p>
        </div>
        <ArrowRight
          weight="regular"
          className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
        />
      </Link>
    </li>
  )
}

export function ScheduleRow({ item }: { item: ScheduleItem }) {
  return (
    <li className="flex items-center gap-3 py-2">
      <span className="flex w-11 shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums">
        <Clock weight="regular" className="size-3.5" />
        {item.time}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{item.title}</p>
        <p className="truncate text-xs text-muted-foreground">{item.meta}</p>
      </div>
    </li>
  )
}

/** Live task counts for the attention card (Module 25): overdue + due today
 *  + high priority, straight from the same storage Tasks uses. Computed in
 *  the initializer (same pattern as TasksWorkspace); server render falls
 *  back to the mock line because storage is empty there. */
function useTaskAttention(): AttentionItem[] {
  const [items] = React.useState<AttentionItem[]>(() => {
    const tasks = readTasks().filter((t) => t.status !== "done")
    if (tasks.length === 0) return needsAttention
    const overdue = tasks.filter((t) => dueBucket(t) === "overdue").length
    const today = tasks.filter((t) => dueBucket(t) === "today").length
    const high = tasks.filter((t) => t.priority === "high").length
    const first: AttentionItem = {
      icon: needsAttention[0].icon,
      title:
        overdue > 0
          ? `${overdue} overdue task${overdue === 1 ? "" : "s"}`
          : `${today} task${today === 1 ? "" : "s"} due today`,
      meta: high > 0 ? `${high} high priority` : `${tasks.length} open total`,
      href: "/tasks",
    }
    return [first, ...needsAttention.slice(1)]
  })
  return items
}

export function NeedsAttentionCard() {
  const items = useTaskAttention()
  return (
    <Card className={tactileCard}>
      <CardHeader>
        <CardTitle className="font-heading">Needs attention</CardTitle>
        <CardDescription>Things waiting on you</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-1">
          {items.map((item) => (
            <AttentionRow key={item.title} item={item} />
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

export function UpcomingScheduleCard() {
  return (
    <Card className={cn(tactileCard)}>
      <CardHeader>
        <CardTitle className="font-heading">Up next</CardTitle>
        <CardDescription>Today&rsquo;s schedule</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {upcomingSchedule.map((item) => (
            <ScheduleRow key={item.title} item={item} />
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
