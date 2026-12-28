import {
  JarvisCommandCenter,
  OverviewGrid,
  RecentActivityCard,
  UpcomingScheduleCard,
} from "@/components/home/home-sections"

function greetingForHour(hour: number): { text: string; sub: string } {
  if (hour < 12) return { text: "Good morning", sub: "Here's what's happening today." }
  if (hour < 18) return { text: "Good afternoon", sub: "Here's where things stand." }
  return { text: "Good evening", sub: "Wrapping up the day." }
}

export default function Page() {
  const hour = new Date().getHours()
  const greeting = greetingForHour(hour)
  const dateLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  })

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <section className="flex flex-col gap-1">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {dateLabel}
        </p>
        <h1 className="font-heading text-2xl font-semibold tracking-tight lg:text-3xl">
          {greeting.text}, Alex
        </h1>
        <p className="text-sm text-muted-foreground">{greeting.sub}</p>
      </section>

      <JarvisCommandCenter />
      <OverviewGrid />

      <section className="grid gap-4 lg:grid-cols-2">
        <RecentActivityCard />
        <UpcomingScheduleCard />
      </section>
    </div>
  )
}
