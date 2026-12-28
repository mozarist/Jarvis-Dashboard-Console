import type { Metadata } from "next"
import { ActivityWorkspace } from "@/components/workspace/activity-workspace"

export const metadata: Metadata = { title: "Activity" }

export default function Page() {
  return <ActivityWorkspace />
}
