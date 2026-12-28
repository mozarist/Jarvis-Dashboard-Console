import type { Metadata } from "next"
import { VoiceStage } from "@/components/voice/voice-stage"

export const metadata: Metadata = { title: "Voice" }

export default function Page() {
  return <VoiceStage />
}
