import type { Metadata } from "next"
import { EngineeringWorkspace } from "@/components/workspace/engineering-workspace"

export const metadata: Metadata = { title: "Engineering" }

export default function Page() {
  return <EngineeringWorkspace />
}
