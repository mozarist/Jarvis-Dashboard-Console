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
    label: "J.A.R.V.I.S",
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

export const userProfile = {
  name: "Azzam Mozarist",
  role: "Workspace owner",
  initials: "AM",
}
