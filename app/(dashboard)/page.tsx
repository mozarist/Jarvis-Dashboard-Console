import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function Page() {
  return (
    <Card className="shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]">
      <CardHeader>
        <CardTitle className="font-heading">Home</CardTitle>
        <CardDescription>
          Command center — implemented in Module 3.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Shell placeholder — the application frame is live; the dashboard
          arrives in Module 3.
        </p>
      </CardContent>
    </Card>
  )
}
