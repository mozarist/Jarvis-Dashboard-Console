"use client"

import * as React from "react"
import { CheckCircle, Link } from "@phosphor-icons/react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { connectedApps, type ConnectedApp } from "@/lib/mock/workspace"
import { cn } from "@/lib/utils"

const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

function AppCard({
  app,
  onToggle,
}: {
  app: ConnectedApp
  onToggle: (name: string) => void
}) {
  const Icon = app.icon
  const connected = app.status === "connected"
  return (
    <Card className={tactileCard}>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Icon weight="regular" className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-heading text-base font-semibold">
              {app.name}
            </p>
            <p className="text-xs tracking-wide text-muted-foreground uppercase">
              {app.service}
            </p>
          </div>
          <Badge variant={connected ? "secondary" : "outline"}>
            {connected ? (
              <>
                <CheckCircle
                  weight="regular"
                  className="size-3 text-emerald-500"
                />
                Connected
              </>
            ) : (
              "Available"
            )}
          </Badge>
        </div>

        <p className="text-sm text-muted-foreground">{app.description}</p>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">{app.lastSync}</span>
          <Button
            size="sm"
            variant={connected ? "outline" : "default"}
            onClick={() => onToggle(app.name)}
            className={cn(
              !connected &&
                "shadow-[inset_0_1px_0_0_rgb(255_255_255/0.2)] active:translate-y-px"
            )}
          >
            <Link weight="regular" />
            {connected ? "Disconnect" : "Connect"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export function AppsWorkspace() {
  const [apps, setApps] = React.useState(connectedApps)

  function toggle(name: string) {
    setApps((prev) =>
      prev.map((a) =>
        a.name === name
          ? {
              ...a,
              status: a.status === "connected" ? "available" : "connected",
              lastSync:
                a.status === "connected" ? "Not connected" : "Synced just now",
            }
          : a
      )
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Connected Apps
        </h1>
        <p className="text-sm text-muted-foreground">
          Connect the services H.A.R.V.E.Y works with.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        {apps.map((app) => (
          <AppCard key={app.name} app={app} onToggle={toggle} />
        ))}
      </section>

      <Card size="sm" className={tactileCard}>
        <CardHeader>
          <CardTitle className="font-heading">How connections work</CardTitle>
          <CardDescription>
            Connecting an app lets H.A.R.V.E.Y read its data for briefs and
            planning. You can disconnect anytime — nothing is shared beyond what
            each app needs.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  )
}
