"use client"

import * as React from "react"
import { CheckCircle, Circle, Flag, Plus } from "@phosphor-icons/react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  initialTasks,
  type Task,
  type TaskFilter,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/mock/workspace"
import { TASKS_STORAGE_KEY, readJson, writeJson } from "@/lib/local-store"
import { cn } from "@/lib/utils"

const tactileCard =
  "shadow-[0_1px_2px_0_rgb(0_0_0/0.04),inset_0_1px_0_0_rgb(255_255_255/0.5)] dark:shadow-[0_1px_2px_0_rgb(0_0_0/0.3),inset_0_1px_0_0_rgb(255_255_255/0.06)]"

const filters: { id: TaskFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "todo", label: "To do" },
  { id: "in-progress", label: "In progress" },
  { id: "done", label: "Done" },
  { id: "high", label: "High priority" },
]

const priorityVariant: Record<
  TaskPriority,
  "destructive" | "secondary" | "outline"
> = {
  high: "destructive",
  medium: "secondary",
  low: "outline",
}

const statusLabel: Record<TaskStatus, string> = {
  todo: "To do",
  "in-progress": "In progress",
  done: "Done",
}

let taskCounter = initialTasks.length

function nextStatus(status: TaskStatus): TaskStatus {
  if (status === "todo") return "in-progress"
  if (status === "in-progress") return "done"
  return "todo"
}

export function TasksWorkspace() {
  const [tasks, setTasks] = React.useState<Task[]>(
    () => readJson<Task[] | null>(TASKS_STORAGE_KEY, null) ?? initialTasks
  )

  React.useEffect(() => {
    writeJson(TASKS_STORAGE_KEY, tasks)
  }, [tasks])
  const [filter, setFilter] = React.useState<TaskFilter>("all")
  const [draft, setDraft] = React.useState("")

  const visible = tasks.filter((t) => {
    if (filter === "all") return true
    if (filter === "high") return t.priority === "high" && t.status !== "done"
    return t.status === filter
  })
  const doneCount = tasks.filter((t) => t.status === "done").length

  function addTask() {
    const title = draft.trim()
    if (!title) return
    setTasks((prev) => [
      {
        id: `t${++taskCounter}`,
        title,
        project: "Inbox",
        due: "Today",
        priority: "medium",
        status: "todo",
      },
      ...prev,
    ])
    setDraft("")
  }

  function toggleDone(task: Task) {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? { ...t, status: t.status === "done" ? "todo" : "done" }
          : t
      )
    )
  }

  function cycleStatus(task: Task) {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id ? { ...t, status: nextStatus(t.status) } : t
      )
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Tasks
        </h1>
        <p className="text-sm text-muted-foreground">
          {doneCount} of {tasks.length} done · localonly
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {filters.map((f) => (
          <Button
            key={f.id}
            size="sm"
            variant={filter === f.id ? "default" : "outline"}
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
          >
            {f.label}
          </Button>
        ))}
      </div>

      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              addTask()
            }
          }}
          placeholder="Add a task…"
          aria-label="New task title"
          className="shadow-[inset_0_1px_2px_0_rgb(0_0_0/0.04)]"
        />
        <Button onClick={addTask} disabled={!draft.trim()}>
          <Plus weight="regular" />
          Add
        </Button>
      </div>

      <Card className={tactileCard}>
        <CardContent className="p-0">
          {visible.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              No tasks match this filter.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {visible.map((task) => (
                <li
                  key={task.id}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3",
                    task.status === "done" && "opacity-60"
                  )}
                >
                  <Checkbox
                    checked={task.status === "done"}
                    onCheckedChange={() => toggleDone(task)}
                    aria-label={`Mark ${task.title} ${task.status === "done" ? "not done" : "done"}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "truncate text-sm font-medium",
                        task.status === "done" && "line-through"
                      )}
                    >
                      {task.title}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {task.project} · due {task.due}
                    </p>
                  </div>
                  <Badge
                    variant={priorityVariant[task.priority]}
                    className="capitalize"
                  >
                    <Flag weight="regular" className="size-3" />
                    {task.priority}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => cycleStatus(task)}
                    className="shrink-0 text-muted-foreground"
                    aria-label={`Status: ${statusLabel[task.status]}. Click to advance.`}
                  >
                    {task.status === "done" ? (
                      <CheckCircle
                        weight="regular"
                        className="text-emerald-500"
                      />
                    ) : (
                      <Circle
                        weight="regular"
                        className={
                          task.status === "in-progress"
                            ? "text-sky-500"
                            : undefined
                        }
                      />
                    )}
                    <span className="hidden sm:inline">
                      {statusLabel[task.status]}
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
