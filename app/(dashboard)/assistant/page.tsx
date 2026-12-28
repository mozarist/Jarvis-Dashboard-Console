import type { Metadata } from "next"
import { AssistantWorkspace } from "@/components/assistant/assistant-workspace"

export const metadata: Metadata = { title: "Assistant" }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams
  const q = params.q
  const initialPrompt = typeof q === "string" && q.trim() ? q.trim() : undefined

  return <AssistantWorkspace initialPrompt={initialPrompt} />
}
