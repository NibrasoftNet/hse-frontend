"use client"

import * as React from "react"
import { cn } from "cn"
import { Badge } from "@workspace/ui/components/badge"
import { statusLabel } from "@workspace/hse/finding-status"

/**
 * A distinct colour for every lifecycle status.
 *
 * The colour carries the mood of the status so a reader can scan a register or
 * a queue without reading every label: neutral for drafts, amber for work that
 * waits on somebody, red for rejected records, green for a healthy lifecycle,
 * and muted grey for a record that left the flow.
 */
export const STATUS_COLOR_CLASSES: Record<string, string> = {
  DRAFT:
    "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200",
  SUBMITTED:
    "border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200",
  APPROVED:
    "border-green-300 bg-green-100 text-green-800 dark:border-green-700 dark:bg-green-950/60 dark:text-green-200",
  RETURNED:
    "border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-700 dark:bg-orange-950/60 dark:text-orange-200",
  REJECTED:
    "border-red-300 bg-red-100 text-red-800 dark:border-red-700 dark:bg-red-950/60 dark:text-red-200",
  AWAITING_RESPONSE:
    "border-sky-300 bg-sky-100 text-sky-800 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-200",
  RESPONSE_SUBMITTED:
    "border-indigo-300 bg-indigo-100 text-indigo-800 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200",
  UNDER_VERIFICATION:
    "border-violet-300 bg-violet-100 text-violet-800 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-200",
  VERIFIED_RETURNED:
    "border-fuchsia-300 bg-fuchsia-100 text-fuchsia-800 dark:border-fuchsia-700 dark:bg-fuchsia-950/60 dark:text-fuchsia-200",
  EXTENDED:
    "border-cyan-300 bg-cyan-100 text-cyan-800 dark:border-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-200",
  CLOSED:
    "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200",
  WITHDRAWN:
    "border-stone-300 bg-stone-100 text-stone-700 dark:border-stone-700 dark:bg-stone-800/60 dark:text-stone-200",
}

/** The colour classes of a status, with a muted fallback for unknown values. */
export function statusColorClass(status?: string | null): string {
  if (!status) return "border-border text-muted-foreground"
  return (
    STATUS_COLOR_CLASSES[status] ?? "border-border text-muted-foreground"
  )
}

type StatusBadgeProps = {
  status?: string | null
  className?: string
}

/** The status of a finding or a response, coloured by its lifecycle stage. */
export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(statusColorClass(status), className)}
    >
      {statusLabel(status)}
    </Badge>
  )
}
