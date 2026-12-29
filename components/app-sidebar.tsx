"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Square } from "@phosphor-icons/react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import {
  loadCurrentId,
  loadSessions,
  markNewSession,
  saveCurrentId,
  SESSIONS_CHANGED_EVENT,
  type ChatSession,
} from "@/lib/chat-sessions"
import { navGroups } from "@/lib/navigation"
import type { UserProfile } from "@/lib/user-profile"

function isActive(pathname: string, url: string) {
  if (url === "/") return pathname === "/"
  return pathname === url || pathname.startsWith(`${url}/`)
}

const RECENT_LIMIT = 8

/** Profile arrives as a prop from the server layout — env vars without the
 *  NEXT_PUBLIC_ prefix never reach client components. */
export function AppSidebar({ userProfile }: { userProfile: UserProfile }) {
  const pathname = usePathname()
  const router = useRouter()
  const [recents, setRecents] = React.useState<ChatSession[]>([])
  const [currentId, setCurrentId] = React.useState<string | null>(null)

  // Recents hydrate after mount (localStorage is client-only) and refresh on
  // the sessions-changed event the workspace dispatches after any mutation.
  React.useEffect(() => {
    function refresh() {
      setRecents(loadSessions().slice(0, RECENT_LIMIT))
      setCurrentId(loadCurrentId())
    }
    refresh()
    window.addEventListener(SESSIONS_CHANGED_EVENT, refresh)
    return () => window.removeEventListener(SESSIONS_CHANGED_EVENT, refresh)
  }, [])

  function openRecent(id: string) {
    saveCurrentId(id)
    router.push("/assistant")
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border p-0 px-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link href="/" />}
              tooltip="H.A.R.V.E.Y"
              className="h-10 data-[active=true]:bg-transparent"
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground shadow-[inset_0_1px_0_0_color-mix(in_oklch,var(--sidebar-primary-foreground)_18%,transparent)]">
                <Square weight="fill" className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold tracking-wide">
                  H.A.R.V.E.Y
                </span>
                <span className="truncate text-xs text-sidebar-foreground/60">
                  Helpful Ally Resolving Various Everyday Yikes
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {/* New chat — primary action, shadcn blocks "Quick Create" pattern */}
        <SidebarGroup className="pb-0">
          <SidebarGroupContent>
            <Button
              className="w-full justify-start gap-2"
              render={<Link href="/assistant" />}
              onClick={() => {
                markNewSession()
                window.dispatchEvent(new CustomEvent(SESSIONS_CHANGED_EVENT))
              }}
              aria-keyshortcuts="Control+Shift+O Meta+Shift+O"
            >
              <span className="flex size-5 items-center justify-center rounded-full bg-primary-foreground/20 text-base leading-none">
                +
              </span>
              New chat
              <span className="ml-auto hidden text-[10px] font-normal opacity-60 xl:inline">
                Ctrl+Shift+O
              </span>
            </Button>
          </SidebarGroupContent>
        </SidebarGroup>

        {navGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="font-heading">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      render={<Link href={item.url} />}
                      isActive={isActive(pathname, item.url)}
                      tooltip={item.title}
                    >
                      <item.icon weight="regular" />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
        {/* Recent chats — mirrors the workspace Chats list (top 8). Hidden
            entirely when collapsed to icons (group label/buttons condense). */}
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel className="font-heading">
            Recent chats
          </SidebarGroupLabel>
          <SidebarGroupContent>
            {recents.length === 0 ? (
              <p className="px-2 py-1 text-xs text-sidebar-foreground/60">
                No chats yet
              </p>
            ) : (
              <SidebarMenu>
                {recents.map((s) => (
                  <SidebarMenuItem key={s.id}>
                    <SidebarMenuButton
                      onClick={() => openRecent(s.id)}
                      isActive={currentId === s.id}
                      tooltip={s.title}
                    >
                      <span className="truncate">{s.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip={userProfile.name}>
              <Avatar className="size-8 rounded-lg">
                <AvatarFallback className="rounded-lg bg-sidebar-accent font-heading text-sidebar-accent-foreground">
                  {userProfile.initials}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-heading font-medium">
                  {userProfile.name}
                </span>
                <span className="truncate text-xs text-sidebar-foreground/60">
                  {userProfile.role}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}
