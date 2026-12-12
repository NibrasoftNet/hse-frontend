"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { formatSiteDateTime } from "@workspace/ui/lib/site-time"
import type { TargetHistoryEntry } from "./types"

type TargetHistoryCardProps = {
  /** Every extension request of the finding, oldest first. */
  entries?: TargetHistoryEntry[]
}

/**
 * The target date history of a finding.
 *
 * Every request keeps the number it was given, the time it was raised, the
 * proposed target, the justification, the approver, the decision time, the
 * comment of the decision, and the target that resulted from it. A rejected
 * request leaves the previous target in place, an approved one moves it.
 */
export function TargetHistoryCard({ entries = [] }: TargetHistoryCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h3">Target date history</CardTitle>
        <CardDescription>
          Every extension request and the resulting target date.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No extension request has been raised for this finding.
          </p>
        ) : (
          <ol className="flex flex-col gap-3" aria-label="Target date history">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="border-border border-l-2 pl-3 text-sm"
              >
                <p className="font-medium">
                  Request {entry.requestNumber} · {entry.status}
                </p>
                <p className="text-muted-foreground">
                  Previous target:{" "}
                  {formatSiteDateTime(entry.oldTargetDateTime)}
                </p>
                <p className="text-muted-foreground">
                  Requested target:{" "}
                  {formatSiteDateTime(entry.newTargetDateTime)}
                </p>
                <p className="text-muted-foreground">
                  Resulting target:{" "}
                  {entry.status === "APPROVED"
                    ? formatSiteDateTime(entry.newTargetDateTime)
                    : formatSiteDateTime(entry.oldTargetDateTime)}
                </p>
                <p>Justification: {entry.reason}</p>
                {entry.decisionComment ? (
                  <p className="text-muted-foreground">
                    Decision: {entry.decisionComment}
                  </p>
                ) : null}
                <p className="text-muted-foreground text-xs">
                  {formatSiteDateTime(entry.createdAt)}
                  {entry.requestedBy?.name
                    ? ` · requested by ${entry.requestedBy.name}`
                    : ""}
                  {entry.decidedBy?.name
                    ? ` · decided by ${entry.decidedBy.name}`
                    : ""}
                  {entry.decidedAt
                    ? ` · ${formatSiteDateTime(entry.decidedAt)}`
                    : ""}
                </p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
