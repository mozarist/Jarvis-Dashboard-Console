import {
  AskHarvey,
  HomeHero,
  NeedsAttentionCard,
  UpcomingScheduleCard,
} from "@/components/home/home-sections"
import { userProfile } from "@/lib/user-profile"

function greetingForHour(hour: number): { text: string; sub: string } {
  if (hour < 12)
    return { text: "Good morning", sub: "Here's what's happening today." }
  if (hour < 18)
    return { text: "Good afternoon", sub: "Here's where things stand." }
  return { text: "Good evening", sub: "Wrapping up the day." }
}

export default function Page() {
  const hour = new Date().getHours()
  const greeting = greetingForHour(hour)

  return (
    <div className="flex flex-col">
      {/* Hero stage: subtle single-hue wash behind the greeting, entity, and ask bar.
          Bottom padding + the cards' negative margin make the cards peek in. */}
      <section className="relative flex min-h-[84svh] items-center justify-center overflow-hidden px-4 pt-12 pb-24 sm:px-8">
        <div
          aria-hidden="true"
          className="harvey-hero-glow pointer-events-none absolute inset-0 animate-harvey-hero bg-[radial-gradient(ellipse_55%_60%_at_50%_42%,rgb(45_212_191/0.14),rgb(45_212_191/0.05)_55%,transparent_78%)] bg-[length:150%_150%] dark:bg-[radial-gradient(ellipse_55%_60%_at_50%_42%,rgb(45_212_191/0.12),rgb(45_212_191/0.04)_55%,transparent_78%)]"
        />
        <div className="relative flex w-full max-w-3xl flex-col items-center gap-8">
          <HomeHero
            greeting={`${greeting.text}, ${userProfile.name.split(/\s+/)[0]}`}
            sub={greeting.sub}
          />
          <AskHarvey />
        </div>
      </section>

      <section className="relative z-10 -mt-10 grid gap-4 lg:grid-cols-2">
        <NeedsAttentionCard />
        <UpcomingScheduleCard />
      </section>
    </div>
  )
}
