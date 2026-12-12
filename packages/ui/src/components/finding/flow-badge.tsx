"use client"

import { Badge } from "@workspace/ui/components/badge"
import {
  flowBadgeLabel,
  flowBadgeVariant,
  summarizeFlow,
} from "@workspace/hse/finding-status"
import type { WorkflowEvent } from "./types"

/**
 * Summarises the lifecycle deviations of a finding so a reader can see at a
 * glance whether it travelled straight through or was returned, extended, or
 * rejected along the way.
 */
export function FlowBadge({
  events = [],
  className,
}: {
  events?: WorkflowEvent[]
  className?: string
}) {
  const summary = summarizeFlow(
    events.map((event) => ({
      action: event.action,
      toStatus: event.toStatus ?? null,
    })),
  )

  return (
    <Badge variant={flowBadgeVariant(summary)} className={className}>
      {flowBadgeLabel(summary)}
    </Badge>
  )
}
