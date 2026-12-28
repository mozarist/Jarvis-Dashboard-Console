"use client"

import { GitBranch, Robot } from "@phosphor-icons/react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  engineeringActivity,
  engineeringCollaborator,
  projects,
  type Project,
} from "@/lib/mock/workspace"
import { cn } from "@/lib/utils"

const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

const statusVariant: Record<Project["status"], "secondary" | "outline"> = {
  active: "secondary",
  paused: "outline",
  review: "secondary",
}

const statusDot: Record<Project["status"], string> = {
  active: "bg-emerald-500",
  paused: "bg-muted-foreground/40",
  review: "bg-amber-500",
}

export function EngineeringWorkspace() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Engineering
        </h1>
        <p className="text-sm text-muted-foreground">
          Active projects and development activity (mock).
        </p>
      </div>

      <Card size="sm" className={tactileCard}>
        <CardContent className="flex items-center gap-3">
          <div className="relative">
            <Avatar className="size-10 rounded-lg">
              <AvatarFallback className="rounded-lg bg-muted">
                <Robot
                  weight="regular"
                  className="size-5 text-muted-foreground"
                />
              </AvatarFallback>
            </Avatar>
            <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full bg-sky-500 ring-2 ring-card" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {engineeringCollaborator.name}{" "}
              <span className="font-normal text-muted-foreground capitalize">
                · {engineeringCollaborator.status}
              </span>
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {engineeringCollaborator.detail}
            </p>
          </div>
          <Badge variant="secondary">Mock collaborator</Badge>
        </CardContent>
      </Card>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className={tactileCard}>
          <CardHeader>
            <CardTitle className="font-heading">Active projects</CardTitle>
            <CardDescription>Repositories J.A.R.V.I.S tracks</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {projects.map((p) => {
                const Icon = p.icon
                return (
                  <li key={p.name} className="flex items-center gap-3 py-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Icon weight="regular" className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate text-sm font-medium">
                        {p.name}
                        <span
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            statusDot[p.status]
                          )}
                          aria-label={p.status}
                        />
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {p.description}
                      </p>
                    </div>
                    <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
                      <GitBranch weight="regular" className="size-3.5" />
                      {p.branch}
                    </span>
                    <Badge
                      variant={statusVariant[p.status]}
                      className="capitalize"
                    >
                      {p.status}
                    </Badge>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>

        <Card className={tactileCard}>
          <CardHeader>
            <CardTitle className="font-heading">Development activity</CardTitle>
            <CardDescription>Recent commits and sessions</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {engineeringActivity.map((a) => {
                const Icon = a.icon
                return (
                  <li key={a.title} className="flex items-center gap-3 py-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Icon weight="regular" className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{a.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {a.detail}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs whitespace-nowrap text-muted-foreground">
                      {a.when}
                    </span>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
