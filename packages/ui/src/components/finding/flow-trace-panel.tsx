"use client"

import * as React from "react"
import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { statusLabel } from "@workspace/hse/finding-status"
import { formatSiteDateTime } from "@workspace/ui/lib/site-time"
import { FlowBadge } from "./flow-badge"
import { StatusBadge } from "./status-badge"
import type { FindingRecord, WorkflowEvent } from "./types"

type FlowTracePanelProps = {
  finding: FindingRecord
  /** The workflow events to trace. Defaults to the events of the record. */
  events?: WorkflowEvent[]
}

/**
 * The flow trace panel.
 *
 * It puts the lifecycle deviations of a finding in one place: the combined flow
 * badge, every transition with its actor and timestamp, and the target dates
 * that resulted from the approved extension requests. A reader can therefore
 * see whether a record travelled straight through or was returned, extended, or
 * rejected along the way.
 */
export function FlowTracePanel({ finding, events }: FlowTracePanelProps) {
  const entries = React.useMemo(() => {
    const workflow = events ?? finding.workflowEvents ?? []

    const collected = [
      ...workflow.map((event) => ({
        id: event.id,
        at: event.createdAt,
        title: statusLabel(event.toStatus ?? event.action),
        fromStatus: event.fromStatus,
        toStatus: event.toStatus,
        detail: event.comment,
        actor: event.createdBy?.name,
        kind: "transition" as const,
      })),
      ...(finding.targetHistory ?? []).map((entry) => ({
        id: entry.id,
        at: entry.createdAt,
        title:
          entry.status === 'APPROVED'
            ? `Target moved to ${formatSiteDateTime(entry.newTargetDateTime)}`
            : `Target date request ${entry.requestNumber} (${entry.status.toLowerCase()})`,
        fromStatus: null,
        toStatus: null,
        // The request number, the justification, and the comment of the
        // decision travel with the target change.
        detail: [
          `Request ${entry.requestNumber}`,
          entry.reason,
          entry.decisionComment ? `Decision: ${entry.decisionComment}` : null,
        ]
          .filter(Boolean)
          .join(' · '),
        actor: entry.decidedBy?.name ?? entry.requestedBy?.name,
        kind: "target" as const,
      })),
    ]

    return collected.sort(
      (left, right) =>
        new Date(left.at).getTime() - new Date(right.at).getTime(),
    )
  }, [events, finding.workflowEvents, finding.targetHistory])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Flow trace</CardTitle>
        <CardDescription>
          Every transition, decision, and resulting target date in the order it
          happened.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <FlowBadge events={events ?? finding.workflowEvents ?? []} />
          <Badge variant="outline">
            {entries.length} recorded {entries.length === 1 ? "event" : "events"}
          </Badge>
        </div>

        {entries.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No lifecycle event has been recorded for this finding yet.
          </p>
        ) : (
          <ol className="flex flex-col gap-3" aria-label="Flow trace">
            {entries.map((entry) => (
              <li
                key={`${entry.kind}-${entry.id}`}
                className="border-border border-l-2 pl-3 text-sm"
              >
                {entry.kind === 'transition' &&
                (entry.fromStatus || entry.toStatus) ? (
                  <div className="flex flex-wrap items-center gap-1 font-medium">
                    {entry.fromStatus ? (
                      <>
                        <StatusBadge status={entry.fromStatus} />
                        <span
                          aria-hidden="true"
                          className="text-muted-foreground text-xs"
                        >
                          →
                        </span>
                      </>
                    ) : null}
                    <StatusBadge status={entry.toStatus} />
                  </div>
                ) : (
                  <p className="font-medium">{entry.title}</p>
                )}
                {entry.detail ? (
                  <p className="text-muted-foreground">{entry.detail}</p>
                ) : null}
                <p className="text-muted-foreground text-xs">
                  {formatSiteDateTime(entry.at)}
                  {entry.actor ? ` · ${entry.actor}` : ''}
                </p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
