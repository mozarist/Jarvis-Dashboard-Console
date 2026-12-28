"use client"

import * as React from "react"

import { JarvisEntity } from "@/components/jarvis/jarvis-entity"
import { JarvisVisualizer } from "@/components/jarvis/jarvis-visualizer"
import {
  jarvisStates,
  type JarvisState,
  type JarvisVisualizerMode,
} from "@/components/jarvis/jarvis-types"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

export default function JarvisIdentityPage() {
  const [state, setState] = React.useState<JarvisState>("idle")
  const [mode, setMode] = React.useState<JarvisVisualizerMode>("ambient")

  return (
    <div className="flex flex-col gap-4">
      <Card className="shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]">
        <CardHeader>
          <CardTitle className="font-heading">
            Jarvis visual identity — review
          </CardTitle>
          <CardDescription>
            Temporary Module 2 review page. Pick a state and mode to inspect
            the entity and visualizer. This route is removed later.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-14 text-xs font-medium text-muted-foreground">
              State
            </span>
            {jarvisStates.map((s) => (
              <Button
                key={s}
                size="sm"
                variant={state === s ? "default" : "outline"}
                onClick={() => setState(s)}
                className="capitalize"
              >
                {s}
              </Button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="w-14 text-xs font-medium text-muted-foreground">
              Mode
            </span>
            {(["ambient", "voice-stage"] as const).map((m) => (
              <Button
                key={m}
                size="sm"
                variant={mode === m ? "default" : "outline"}
                onClick={() => setMode(m)}
                className="capitalize"
              >
                {m}
              </Button>
            ))}
          </div>

          <JarvisVisualizer state={state} mode={mode} />
        </CardContent>
      </Card>

      <Card className="shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]">
        <CardHeader>
          <CardTitle className="font-heading">All states</CardTitle>
          <CardDescription>
            Same silhouette across states — only motion, gradient, and glow
            change. Sizes: 40 / 64 / 96.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {jarvisStates.map((s) => (
            <div
              key={s}
              className={cn(
                "flex items-end justify-center gap-3 rounded-xl border border-border bg-muted/40 p-4",
                state === s && "ring-1 ring-primary/40",
              )}
            >
              <div className="flex flex-col items-center gap-2">
                <JarvisEntity state={s} size={40} />
                <span className="text-[11px] capitalize text-muted-foreground">
                  {s} · 40
                </span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <JarvisEntity state={s} size={64} />
                <span className="text-[11px] capitalize text-muted-foreground">
                  {s} · 64
                </span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <JarvisEntity state={s} size={96} />
                <span className="text-[11px] capitalize text-muted-foreground">
                  {s} · 96
                </span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
