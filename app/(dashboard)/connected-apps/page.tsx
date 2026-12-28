import type { Metadata } from "next"
import { AppsWorkspace } from "@/components/workspace/apps-workspace"

export const metadata: Metadata = { title: "Connected Apps" }

export default function Page() {
  return <AppsWorkspace />
}
