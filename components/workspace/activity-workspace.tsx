"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { activityFeed } from "@/lib/mock/workspace"

const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

const groups = ["Today", "Yesterday", "Earlier"] as const

export function ActivityWorkspace() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Activity
        </h1>
        <p className="text-sm text-muted-foreground">
          Everything across your workspace, newest first (mock).
        </p>
      </div>

      <Card className={tactileCard}>
        <CardHeader>
          <CardTitle className="font-heading">Timeline</CardTitle>
          <CardDescription>Chronological feed</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {groups.map((group) => {
            const items = activityFeed.filter((i) => i.group === group)
            if (items.length === 0) return null
            return (
              <section key={group} aria-label={group}>
                <h2 className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {group}
                </h2>
                <ul className="divide-y divide-border">
                  {items.map((item) => {
                    const Icon = item.icon
                    return (
                      <li
                        key={item.title}
                        className="flex items-center gap-3 py-2.5"
                      >
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <Icon weight="regular" className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.detail}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs whitespace-nowrap text-muted-foreground">
                          {item.when}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
