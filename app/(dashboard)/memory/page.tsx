import type { Metadata } from "next"
import { MemoryWorkspace } from "@/components/workspace/memory-workspace"

export const metadata: Metadata = { title: "Memory" }

export default function Page() {
  return <MemoryWorkspace />
}
