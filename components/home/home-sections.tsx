"use client"

import Link from "next/link"
import { ArrowRight, Clock } from "@phosphor-icons/react"

import { JarvisVisualizer } from "@/components/jarvis/jarvis-visualizer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  jarvisStatus,
  jarvisSuggestions,
  overviewCards,
  recentActivity,
  upcomingSchedule,
  type ActivityItem,
  type OverviewCard,
  type ScheduleItem,
} from "@/lib/mock/home"
import { cn } from "@/lib/utils"

/** Shared tactile card surface (matches shell placeholders). */
export const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

export function OverviewGrid() {
  return (
    <section
      aria-label="Overview"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {overviewCards.map((card) => (
        <OverviewCardItem key={card.label} card={card} />
      ))}
    </section>
  )
}

function OverviewCardItem({ card }: { card: OverviewCard }) {
  const Icon = card.icon
  return (
    <Card size="sm" className={tactileCard}>
      <CardContent className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {card.label}
          </span>
          <span className="font-heading text-2xl font-semibold tabular-nums">
            {card.value}
          </span>
          <span className="text-xs text-muted-foreground">{card.hint}</span>
        </div>
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Icon weight="regular" className="size-4.5" />
        </div>
      </CardContent>
    </Card>
  )
}

export function ActivityRow({ item }: { item: ActivityItem }) {
  const Icon = item.icon
  return (
    <li className="flex items-center gap-3 py-2">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon weight="regular" className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{item.title}</p>
        <p className="truncate text-xs text-muted-foreground">{item.meta}</p>
      </div>
      <span className="shrink-0 text-xs whitespace-nowrap text-muted-foreground">
        {item.when}
      </span>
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

export function JarvisCommandCenter() {
  return (
    <Card className={cn(tactileCard, "overflow-hidden")}>
      <div className="grid lg:grid-cols-[1fr_320px]">
        <CardContent className="flex flex-col justify-center gap-5 py-8">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <h2 className="font-heading text-xl font-semibold">
                {jarvisStatus.headline}
              </h2>
              <Badge variant="secondary" className="capitalize">
                {jarvisStatus.state}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {jarvisStatus.subline}
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {jarvisSuggestions.map((s) => {
              const Icon = s.icon
              return (
                <Button
                  key={s.label}
                  variant="outline"
                  className="justify-start shadow-none"
                  render={
                    <Link
                      href={`/assistant?q=${encodeURIComponent(s.prompt)}`}
                    />
                  }
                >
                  <Icon weight="regular" />
                  {s.label}
                </Button>
              )
            })}
          </div>

          <div>
            <Button
              size="sm"
              render={<Link href="/assistant" />}
              className="shadow-[inset_0_1px_0_0_rgb(255_255_255/0.2),0_1px_2px_0_rgb(0_0_0/0.08)] active:translate-y-px"
            >
              Open Assistant
              <ArrowRight weight="regular" />
            </Button>
          </div>
        </CardContent>

        <div className="relative min-h-56 border-t border-border lg:min-h-full lg:border-t-0 lg:border-l">
          <JarvisVisualizer
            state={jarvisStatus.state}
            mode="ambient"
            bars={20}
            className="absolute inset-0 h-full min-h-56 rounded-none lg:min-h-full"
          />
        </div>
      </div>
    </Card>
  )
}

export function RecentActivityCard() {
  return (
    <Card className={tactileCard}>
      <CardHeader>
        <CardTitle className="font-heading">Recent activity</CardTitle>
        <CardDescription>Latest across your workspace</CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            size="sm"
            render={<Link href="/activity" />}
            className="text-muted-foreground"
          >
            View all
            <ArrowRight weight="regular" />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {recentActivity.map((item) => (
            <ActivityRow key={item.title} item={item} />
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

export function UpcomingScheduleCard() {
  return (
    <Card className={tactileCard}>
      <CardHeader>
        <CardTitle className="font-heading">Up today</CardTitle>
        <CardDescription>Upcoming schedule</CardDescription>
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
