"use client"

import Link from "next/link"
import { ArrowRight, House } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"

/** Client actions for the 404 page (icons live here — Phosphor SSR rule). */
export function NotFoundActions() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button render={<Link href="/" />}>
        <House weight="regular" />
        Back to Home
      </Button>
      <Button variant="outline" render={<Link href="/assistant" />}>
        Ask J.A.R.V.I.S
        <ArrowRight weight="regular" />
      </Button>
    </div>
  )
}
