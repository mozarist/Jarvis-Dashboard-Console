"use client"

import * as React from "react"
import { CaretLeft, CaretRight } from "@phosphor-icons/react"
import { DayPicker, type DayPickerProps } from "react-day-picker"

import { cn } from "@/lib/utils"

/** shadcn Calendar on react-day-picker v10 (base-nova style, Phosphor
 *  chevrons to match the project iconLibrary). Theme tokens only. */
function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  formatters,
  components,
  ...props
}: DayPickerProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("group/calendar p-3 select-none", className)}
      captionLayout={captionLayout}
      formatters={{
        formatMonthDropdown: (date) =>
          date.toLocaleDateString("en-US", { month: "short" }),
        ...formatters,
      }}
      classNames={{
        months: "flex gap-4 flex-col md:flex-row relative",
        month: "flex w-full flex-col gap-4",
        month_caption:
          "flex items-center justify-center px-10 h-8 text-sm font-medium",
        dropdowns:
          "w-full flex items-center justify-center gap-1.5 text-sm font-medium",
        dropdown_root:
          "relative has-focus-visible:ring-ring/50 has-focus-visible:ring-[3px] rounded-md",
        dropdown: "absolute inset-0 opacity-0 cursor-pointer",
        caption_label: "text-sm font-medium select-none",
        month_grid: "w-full border-collapse space-x-0 space-y-0",
        weekdays: "flex",
        weekday:
          "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem] select-none",
        week: "flex w-full mt-2",
        day: "relative p-0 text-center text-sm select-none",
        day_button:
          "size-9 rounded-md p-0 font-normal leading-none text-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 aria-disabled:opacity-50",
        range_start:
          "rounded-l-md bg-accent [&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary",
        range_middle:
          "rounded-none bg-accent [&>button]:text-accent-foreground [&>button]:hover:bg-accent",
        range_end:
          "rounded-r-md bg-accent [&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary",
        today:
          "[&>button]:font-semibold [&>button]:relative [&>button]:after:absolute [&>button]:after:bottom-1 [&>button]:after:left-1/2 [&>button]:after:size-1 [&>button]:after:-translate-x-1/2 [&>button]:after:rounded-full [&>button]:after:bg-primary",
        outside:
          "text-muted-foreground opacity-50 [&>button]:text-muted-foreground [&>button]:opacity-50",
        disabled: "text-muted-foreground opacity-50",
        hidden: "invisible",
        nav: "absolute inset-x-0 top-0 flex w-full items-center justify-between",
        button_previous:
          "size-8 rounded-md p-0 inline-flex items-center justify-center text-sm font-medium hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50",
        button_next:
          "size-8 rounded-md p-0 inline-flex items-center justify-center text-sm font-medium hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50",
        ...classNames,
      }}
      components={{
        Chevron: ({
          orientation,
          className: chevronClass,
          ...chevronProps
        }) => {
          const Icon = orientation === "left" ? CaretLeft : CaretRight
          return (
            <Icon
              weight="regular"
              className={cn("size-4", chevronClass)}
              aria-hidden="true"
              {...(chevronProps as React.SVGProps<SVGSVGElement>)}
            />
          )
        },
        ...components,
      }}
      {...props}
    />
  )
}

export { Calendar }
