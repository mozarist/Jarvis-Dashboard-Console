"use client"

import * as React from "react"
import Link from "next/link"
import { BellRinging, Check } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { activityFeed } from "@/lib/mock/workspace"
import { cn } from "@/lib/utils"

const INITIAL_READ = Math.max(0, activityFeed.length - 3)

export function NotificationsPopover() {
  const [readCount, setReadCount] = React.useState(INITIAL_READ)
  const unread = activityFeed.length - readCount

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Notifications"
            className="relative"
          />
        }
      >
        <BellRinging weight="regular" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-0.5 text-[8px] leading-none font-semibold text-primary-foreground tabular-nums ring-2 ring-background">
            {unread}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setReadCount(activityFeed.length)}
            disabled={unread === 0}
            className="gap-1 text-xs text-muted-foreground"
          >
            <Check weight="regular" className="size-3.5" />
            Mark all read
          </Button>
        </div>
        <Separator />
        <ul className="max-h-72 overflow-y-auto">
          {activityFeed.map((item, i) => {
            const Icon = item.icon
            const isUnread = i >= readCount
            return (
              <li
                key={item.title}
                className={cn(
                  "flex items-start gap-3 px-4 py-2.5",
                  isUnread && "bg-muted/50"
                )}
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Icon weight="regular" className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {item.detail} · {item.when}
                  </p>
                </div>
                {isUnread && (
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                )}
              </li>
            )
          })}
        </ul>
        <Separator />
        <div className="px-4 py-2.5">
          <Button
            variant="ghost"
            size="sm"
            render={<Link href="/activity" />}
            className="w-full justify-center text-xs text-muted-foreground"
          >
            View full activity
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
