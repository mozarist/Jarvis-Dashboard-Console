import type { Metadata } from "next"

import { NotFoundActions } from "@/components/not-found-actions"
import { JarvisEntity } from "@/components/jarvis/jarvis-entity"

export const metadata: Metadata = {
  title: "Page not found",
}

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <JarvisEntity state="error" size={128} />

      <div className="flex max-w-md flex-col items-center gap-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          404
        </p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          That page doesn&rsquo;t exist
        </h1>
        <p className="text-sm text-muted-foreground">
          I looked everywhere — this route isn&rsquo;t part of the workspace.
          Let&rsquo;s get you back somewhere useful.
        </p>
      </div>

      <NotFoundActions />
    </main>
  )
}
