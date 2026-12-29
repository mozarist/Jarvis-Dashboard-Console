"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { Moon, Sun } from "@phosphor-icons/react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SETTINGS_STORAGE_KEY, readJson, writeJson } from "@/lib/local-store"
import {
  personalityOptions,
  settingsSections,
  voiceOptions,
} from "@/lib/mock/workspace"

const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

function SettingRow({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="flex flex-col gap-0.5">
        <Label className="text-sm font-medium">{label}</Label>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

function AppearancePanel() {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === "dark"

  return (
    <div className="divide-y divide-border">
      <SettingRow
        label="Theme"
        hint="Light/dark follows the same toggle as the header."
      >
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={!isDark ? "default" : "outline"}
            onClick={() => setTheme("light")}
            aria-pressed={!isDark}
          >
            <Sun weight="regular" />
            Light
          </Button>
          <Button
            size="sm"
            variant={isDark ? "default" : "outline"}
            onClick={() => setTheme("dark")}
            aria-pressed={isDark}
          >
            <Moon weight="regular" />
            Dark
          </Button>
        </div>
      </SettingRow>
      <SettingRow
        label="Reduce motion"
        hint="Harvey animations already respect your OS setting."
      >
        <Switch aria-label="Reduce motion (follows OS)" disabled />
      </SettingRow>
    </div>
  )
}

type PersistedSettings = {
  personality: string
  proactive: boolean
  voice: string
  autoplay: boolean
  taskReminders: boolean
  weeklyDigest: boolean
}

const defaultSettings: PersistedSettings = {
  personality: personalityOptions[0],
  proactive: true,
  voice: voiceOptions[0],
  autoplay: true,
  taskReminders: true,
  weeklyDigest: false,
}

function usePersistedSettings() {
  // Lazy initializer reads storage once (client-only component, no SSR mismatch
  // because Settings panels mount after hydration in the dashboard layout).
  const [settings, setSettings] = React.useState<PersistedSettings>(() => ({
    ...defaultSettings,
    ...readJson<Partial<PersistedSettings>>(SETTINGS_STORAGE_KEY, {}),
  }))

  const update = React.useCallback((patch: Partial<PersistedSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      writeJson(SETTINGS_STORAGE_KEY, next)
      return next
    })
  }, [])

  return [settings, update] as const
}

function PersonalityPanel() {
  const [settings, update] = usePersistedSettings()
  const value = settings.personality
  return (
    <div className="divide-y divide-border">
      <SettingRow
        label="Response style"
        hint="Affects how briefs and summaries are phrased."
      >
        <Select
          value={value}
          onValueChange={(v) => v && update({ personality: v })}
        >
          <SelectTrigger className="w-40" aria-label="Response style">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {personalityOptions.map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </SettingRow>
      <SettingRow
        label="Proactive suggestions"
        hint="Surface next-step suggestions in the command center."
      >
        <Switch
          checked={settings.proactive}
          onCheckedChange={(v) => update({ proactive: v })}
          aria-label="Proactive suggestions"
        />
      </SettingRow>
    </div>
  )
}

function VoicePanel() {
  const [settings, update] = usePersistedSettings()
  const value = settings.voice
  const autoplay = settings.autoplay
  return (
    <div className="divide-y divide-border">
      <SettingRow label="Voice" hint="Pick the voice used in voice mode.">
        <Select value={value} onValueChange={(v) => v && update({ voice: v })}>
          <SelectTrigger className="w-40" aria-label="Voice">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {voiceOptions.map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </SettingRow>
      <SettingRow
        label="Autoplay replies"
        hint="Speak replies automatically after listening."
      >
        <Switch
          checked={autoplay}
          onCheckedChange={(v) => update({ autoplay: v })}
          aria-label="Autoplay replies"
        />
      </SettingRow>
    </div>
  )
}

function NotificationsPanel() {
  const [settings, update] = usePersistedSettings()
  const taskReminders = settings.taskReminders
  const weeklyDigest = settings.weeklyDigest
  return (
    <div className="divide-y divide-border">
      <SettingRow
        label="Task reminders"
        hint="A nudge when a high-priority task is due."
      >
        <Switch
          checked={taskReminders}
          onCheckedChange={(v) => update({ taskReminders: v })}
          aria-label="Task reminders"
        />
      </SettingRow>
      <SettingRow
        label="Weekly digest"
        hint="One summary every Monday morning."
      >
        <Switch
          checked={weeklyDigest}
          onCheckedChange={(v) => update({ weeklyDigest: v })}
          aria-label="Weekly digest"
        />
      </SettingRow>
      <SettingRow label="Sound" hint="Subtle sounds for completions.">
        <Switch disabled aria-label="Sound" />
      </SettingRow>
    </div>
  )
}

/** Brain connection status (Settings tab). Polls our own proxy, which probes
 *  the configured provider (OpenJarvis by default) server-side. */
function ConnectionPanel() {
  const [status, setStatus] = React.useState<{
    ok: boolean
    detail: string
  } | null>(null)
  const [checking, setChecking] = React.useState(false)

  const check = React.useCallback(() => {
    setChecking(true)
    fetch("/api/health")
      .then((res) => res.json() as Promise<{ ok: boolean; detail: string }>)
      .then(setStatus)
      .catch(() => setStatus({ ok: false, detail: "unreachable" }))
      .finally(() => setChecking(false))
  }, [])

  React.useEffect(() => {
    let alive = true
    fetch("/api/health")
      .then((res) => res.json() as Promise<{ ok: boolean; detail: string }>)
      .then((data) => {
        if (alive) setStatus(data)
      })
      .catch(() => {
        if (alive) setStatus({ ok: false, detail: "unreachable" })
      })
    return () => {
      alive = false
    }
  }, [])

  return (
    <div className="divide-y divide-border">
      <SettingRow
        label="Brain connection"
        hint="H.A.R.V.E.Y console → OpenJarvis (loopback) → ZenModule models. Restart `jarvis serve` if this shows disconnected."
      >
        <div className="flex items-center gap-2">
          <Badge variant={status?.ok ? "default" : "secondary"}>
            <span
              aria-hidden="true"
              className={
                "size-1.5 rounded-full " +
                (status?.ok ? "bg-primary-foreground" : "bg-destructive")
              }
            />
            {status === null
              ? "Checking…"
              : status.ok
                ? "Connected"
                : status.detail}
          </Badge>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void check()}
            disabled={checking}
          >
            {checking ? "Checking…" : "Re-check"}
          </Button>
        </div>
      </SettingRow>
    </div>
  )
}

export function SettingsWorkspace() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Preferences stay on this device — nothing is sent anywhere.
        </p>
      </div>

      <Card className={tactileCard}>
        <Tabs defaultValue="appearance">
          <CardHeader className="pb-0">
            <TabsList aria-label="Settings sections">
              {settingsSections.map((s) => {
                const Icon = s.icon
                return (
                  <TabsTrigger key={s.id} value={s.id}>
                    <Icon weight="regular" className="size-4" />
                    <span className="hidden sm:inline">
                      {s.title.replace("Assistant ", "")}
                    </span>
                  </TabsTrigger>
                )
              })}
              <TabsTrigger value="connection">
                <span className="hidden sm:inline">Connection</span>
                <span className="sm:hidden">Link</span>
              </TabsTrigger>
            </TabsList>
          </CardHeader>
          <CardContent>
            <TabsContent value="appearance" className="mt-0">
              <p className="pb-1 text-sm text-muted-foreground">
                {settingsSections[0].description}
              </p>
              <AppearancePanel />
            </TabsContent>
            <TabsContent value="personality" className="mt-0">
              <p className="pb-1 text-sm text-muted-foreground">
                {settingsSections[1].description}
              </p>
              <PersonalityPanel />
            </TabsContent>
            <TabsContent value="voice" className="mt-0">
              <p className="pb-1 text-sm text-muted-foreground">
                {settingsSections[2].description}
              </p>
              <VoicePanel />
            </TabsContent>
            <TabsContent value="notifications" className="mt-0">
              <p className="pb-1 text-sm text-muted-foreground">
                {settingsSections[3].description}
              </p>
              <NotificationsPanel />
            </TabsContent>
            <TabsContent value="connection" className="mt-0">
              <p className="pb-1 text-sm text-muted-foreground">
                Live status of the brain behind Assistant and Voice. The
                dashboard is a console — chat runs through your local OpenJarvis
                server, which calls cloud models.
              </p>
              <ConnectionPanel />
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>
    </div>
  )
}
