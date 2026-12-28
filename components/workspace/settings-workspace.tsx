"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { Moon, Sun } from "@phosphor-icons/react"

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
        hint="Jarvis animations already respect your OS setting."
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
      <SettingRow
        label="Voice"
        hint="Pick the voice used in voice mode (mock)."
      >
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
      <SettingRow
        label="Sound"
        hint="Subtle sounds for completions (not wired in this prototype)."
      >
        <Switch disabled aria-label="Sound (not wired)" />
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
          </CardContent>
        </Tabs>
      </Card>
    </div>
  )
}
