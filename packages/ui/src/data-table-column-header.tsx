"use client"

import * as React from "react"
import { type Column } from "@tanstack/react-table"
import { cn } from "./utils"

interface DataTableColumnHeaderProps<TData, TValue>
  extends React.HTMLAttributes<HTMLDivElement> {
  column: Column<TData, TValue>
  title: string
}

export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) {
    return <div className={cn(className)}>{title}</div>
  }

  const sorted = column.getIsSorted()

  return (
    <button
      className={cn(
        "-ml-3 flex h-8 items-center gap-1 rounded-md px-3 text-xs font-medium uppercase tracking-wider",
        "hover:bg-accent hover:text-accent-foreground",
        "data-[state=open]:bg-accent",
        className
      )}
      onClick={() => column.toggleSorting(sorted === "asc")}
    >
      <span>{title}</span>
      <span className="ml-1 text-muted-foreground">
        {sorted === "asc" ? "↑" : sorted === "desc" ? "↓" : "↕"}
      </span>
    </button>
  )
}
