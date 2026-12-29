import {
  Brain,
  ChatCircleText,
  ClockCounterClockwise,
  Code,
  Gear,
  House,
  ListChecks,
  Plugs,
  type Icon,
} from "@phosphor-icons/react"

export type NavItem = {
  title: string
  url: string
  icon: Icon
}

export type NavGroup = {
  label: string
  items: NavItem[]
}

export const navGroups: NavGroup[] = [
  {
    label: "H.A.R.V.E.Y",
    items: [
      { title: "Home", url: "/", icon: House },
      { title: "Assistant", url: "/assistant", icon: ChatCircleText },
      { title: "Tasks", url: "/tasks", icon: ListChecks },
    ],
  },
  {
    label: "Workspace",
    items: [
      { title: "Connected Apps", url: "/connected-apps", icon: Plugs },
      { title: "Engineering", url: "/engineering", icon: Code },
      { title: "Memory", url: "/memory", icon: Brain },
    ],
  },
  {
    label: "System",
    items: [
      { title: "Activity", url: "/activity", icon: ClockCounterClockwise },
      { title: "Settings", url: "/settings", icon: Gear },
    ],
  },
]

/** Owner profile (neutral module — env-backed, icon-free for server use). */
export { userProfile } from "./user-profile"

/** Breadcrumb trail for the topbar, derived from the nav structure (single
 *  source of truth). Longest match wins so `/assistant/voice` resolves to
 *  H.A.R.V.E.Y → Assistant → Voice. Home is just "Home". */
export function breadcrumbForPathname(pathname: string): string[] {
  if (pathname === "/") return ["Home"]
  for (const group of navGroups) {
    const item = [...group.items]
      .sort((a, b) => b.url.length - a.url.length)
      .find(
        (i) =>
          i.url !== "/" &&
          (pathname === i.url || pathname.startsWith(`${i.url}/`))
      )
    if (item) {
      const labels = [group.label, item.title]
      const rest = pathname.slice(item.url.length).trim()
      if (rest) {
        for (const seg of rest.split("/").filter(Boolean)) {
          labels.push(seg[0].toUpperCase() + seg.slice(1))
        }
      }
      return labels
    }
  }
  return ["Workspace"]
}
