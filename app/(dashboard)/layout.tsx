import { cookies } from "next/headers"

import { AppSidebar } from "@/components/app-sidebar"
import { CommandPalette } from "@/components/command-palette"
import { ShortcutHelpMount } from "@/components/shortcut-help"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import {
  SIDEBAR_WIDTH_COOKIE_NAME,
  clampSidebarWidth,
} from "@/lib/sidebar-width"
import { userProfile } from "@/lib/user-profile"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false"
  const widthCookie = cookieStore.get(SIDEBAR_WIDTH_COOKIE_NAME)?.value
  const parsedWidth = widthCookie ? Number(widthCookie) : NaN
  const defaultWidthPx = Number.isFinite(parsedWidth)
    ? clampSidebarWidth(parsedWidth)
    : undefined

  return (
    <SidebarProvider defaultOpen={defaultOpen} defaultWidthPx={defaultWidthPx}>
      <AppSidebar userProfile={userProfile} />
      <SidebarInset className="min-h-svh">
        <CommandPalette />
        <ShortcutHelpMount />
        <SiteHeader />
        <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 p-4 lg:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
