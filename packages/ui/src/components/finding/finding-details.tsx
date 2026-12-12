"use client"

import * as React from "react"
import { cn } from "cn"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { statusLabel } from "@workspace/hse/finding-status"
import { formatSiteDate, formatSiteDateTime } from "@workspace/ui/lib/site-time"
import { FlowBadge } from "./flow-badge"
import { StatusBadge } from "./status-badge"
import { TargetHistoryCard } from "./target-history"
import type { FindingRecord } from "./types"

const TABS = [
  { key: "general", label: "General Information" },
  { key: "observation", label: "Observation Details" },
  { key: "evidence", label: "Attachments and Evidence" },
  { key: "responses", label: "Corrective and Preventive Actions" },
  { key: "closure", label: "Closing Information" },
  { key: "discussion", label: "Comments and Discussion" },
  { key: "history", label: "Workflow History" },
] as const

type TabKey = (typeof TABS)[number]["key"]

type FindingDetailsProps = {
  finding: FindingRecord
  /** The original observation fields are read-only for a contractor. */
  readOnlyObservation?: boolean
  /** Renders the evidence tab body supplied by the host application. */
  renderEvidence?: () => React.ReactNode
  /** Renders the response tab body supplied by the host application. */
  renderResponses?: () => React.ReactNode
  /** Renders the flow trace in the history tab instead of the default list. */
  renderFlowTrace?: () => React.ReactNode
  comment?: string
  onCommentChange?: (value: string) => void
  onAddComment?: () => void
  commentBusy?: boolean
  commentError?: string | null
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 border-b py-2 last:border-b-0 sm:grid-cols-[220px_1fr] sm:gap-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{value ?? "—"}</dd>
    </div>
  )
}

function RichText({ html }: { html?: string | null }) {
  if (!html) return <span className="text-muted-foreground">—</span>
  return (
    <div
      className="text-sm leading-relaxed [&_li]:ml-4 [&_li]:list-disc [&_p]:mb-2 [&_ul]:mb-2"
      // The stored value is sanitised on the server before it is persisted.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

/**
 * The Finding Details screen.
 *
 * The tabs mirror the sections of the official record so a reader always
 * finds the general information, the observation, the evidence, the response,
 * the closure, the discussion, and the history in the same order.
 */
export function FindingDetails({
  finding,
  readOnlyObservation,
  renderEvidence,
  renderResponses,
  renderFlowTrace,
  comment,
  onCommentChange,
  onAddComment,
  commentBusy,
  commentError,
}: FindingDetailsProps) {
  const [tab, setTab] = React.useState<TabKey>("general")

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={finding.status} />
        <FlowBadge events={finding.workflowEvents ?? []} />
        <span className="text-sm text-muted-foreground">
          Days open: {finding.daysOpen ?? "—"}
        </span>
        <span className="text-sm text-muted-foreground">
          Target: {formatSiteDate(finding.targetDateTime)}
        </span>
        {finding.closedAt ? (
          <span className="text-sm text-muted-foreground">
            Closed: {formatSiteDateTime(finding.closedAt)}
          </span>
        ) : null}
      </div>

      <div
        role="tablist"
        aria-label="Finding details sections"
        className="flex flex-wrap gap-1 border-b border-border"
      >
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            id={`finding-tab-${item.key}`}
            aria-selected={tab === item.key}
            aria-controls={`finding-panel-${item.key}`}
            onClick={() => setTab(item.key)}
            className={cn(
              "px-3 py-2 text-sm font-medium",
              tab === item.key
                ? "border-b-2 border-primary text-foreground"
                : "border-b-2 border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`finding-panel-${tab}`}
        aria-labelledby={`finding-tab-${tab}`}
        tabIndex={0}
        className="flex flex-col gap-4"
      >
        {tab === "general" ? (
          <Card>
            <CardHeader>
              <CardTitle as="h2">General information</CardTitle>
              <CardDescription>
                The record number, routing, and the timing the platform tracks.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl>
                <Row label="Finding number" value={finding.recordNumber} />
                <Row
                  label="Revision"
                  value={`Rev ${finding.revisionNumber ?? 0}`}
                />
                <Row
                  label="Classification"
                  value={
                    finding.classification === "EXTERNAL"
                      ? "External"
                      : "Internal"
                  }
                />
                <Row
                  label="Assignment"
                  value={
                    finding.assignmentMode === "INTERNAL_POOL"
                      ? "Internal responder pool"
                      : "Assigned to a contractor"
                  }
                />
                <Row
                  label="Project"
                  value={finding.project?.name ?? finding.projectId}
                />
                <Row
                  label="Observer"
                  value={finding.observer?.name ?? finding.observerId}
                />
                <Row
                  label="Assigned super approver"
                  value={
                    finding.superApprover?.name ??
                    finding.superApproverId ??
                    "Only the Initiator of the record"
                  }
                />
                <Row
                  label="Area"
                  value={finding.area?.name ?? finding.areaId}
                />
                <Row label="Place of finding" value={finding.place} />
                <Row
                  label="Contractor"
                  value={
                    finding.contractor?.name ?? finding.contractorId ?? "—"
                  }
                />
                <Row
                  label="Supervisor available"
                  value={
                    finding.supervisorAvailable === null ||
                    finding.supervisorAvailable === undefined
                      ? "—"
                      : finding.supervisorAvailable
                        ? "Yes"
                        : "No"
                  }
                />
                <Row
                  label="Safety officer available"
                  value={
                    finding.safetyOfficerAvailable === null ||
                    finding.safetyOfficerAvailable === undefined
                      ? "—"
                      : finding.safetyOfficerAvailable
                        ? "Yes"
                        : "No"
                  }
                />
                <Row
                  label="Investigation required"
                  value={finding.investigationRequired ? "Yes" : "No"}
                />
                <Row
                  label="Finding date and time"
                  value={formatSiteDateTime(finding.findingDateTime)}
                />
                <Row
                  label="Target date"
                  value={formatSiteDate(finding.targetDateTime)}
                />
                <Row
                  label="Submitted"
                  value={formatSiteDateTime(finding.submittedAt)}
                />
              </dl>
            </CardContent>
          </Card>
        ) : null}

        {tab === "observation" ? (
          <Card>
            <CardHeader>
              <CardTitle as="h2">Observation details</CardTitle>
              <CardDescription>
                {readOnlyObservation
                  ? "The original observation is read-only for the assigned contractor."
                  : "What was observed and how it was classified."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl>
                <Row label="Finding type" value={finding.findingType} />
                <Row
                  label="Main category"
                  value={finding.category?.name ?? finding.categoryId}
                />
                <Row
                  label="Sub category"
                  value={
                    finding.subcategory?.name ?? finding.subcategoryId ?? "—"
                  }
                />
                <Row
                  label="Potential consequence"
                  value={finding.potentialConsequence}
                />
                <Row
                  label="Consequence explanation"
                  value={<RichText html={finding.consequenceExplanation} />}
                />
                <Row label="Activity" value={finding.activity} />
                <Row
                  label="Finding description"
                  value={<RichText html={finding.description} />}
                />
                <Row
                  label="Immediate rectification"
                  value={<RichText html={finding.immediateRectification} />}
                />
                <Row label="Project phase" value={finding.projectPhase} />
                <Row
                  label="Environmental category"
                  value={
                    finding.environmentalCategory?.name ??
                    finding.environmentalCategoryId ??
                    "—"
                  }
                />
              </dl>
            </CardContent>
          </Card>
        ) : null}

        {tab === "evidence" ? (
          renderEvidence ? (
            renderEvidence()
          ) : (
            <Card>
              <CardContent className="text-sm text-muted-foreground">
                No evidence panel is available for this record.
              </CardContent>
            </Card>
          )
        ) : null}

        {tab === "responses" ? (
          renderResponses ? (
            renderResponses()
          ) : (
            <Card>
              <CardContent className="text-sm text-muted-foreground">
                No response has been recorded for this finding yet.
              </CardContent>
            </Card>
          )
        ) : null}

        {tab === "closure" ? (
          <Card>
            <CardHeader>
              <CardTitle as="h2">Closing information</CardTitle>
              <CardDescription>
                The closure is only written when the Super Approver accepts the
                response.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {finding.status === "CLOSED" ? (
                <dl>
                  <Row
                    label="Closed at"
                    value={formatSiteDateTime(finding.closedAt)}
                  />
                  <Row
                    label="Final status"
                    value={statusLabel(finding.status)}
                  />
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground">
                  This finding is not closed yet.
                </p>
              )}
            </CardContent>
          </Card>
        ) : null}

        {tab === "discussion" ? (
          <Card>
            <CardHeader>
              <CardTitle as="h2">Comments and discussion</CardTitle>
              <CardDescription>
                Comments stay inside the record scope of the finding.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {commentError ? (
                <Alert variant="destructive">
                  <AlertTitle>The comment was not added</AlertTitle>
                  <AlertDescription>{commentError}</AlertDescription>
                </Alert>
              ) : null}

              <ol className="flex flex-col gap-3">
                {(finding.comments ?? []).map((entry) => (
                  <li
                    key={entry.id}
                    className="border-l-2 border-border pl-3 text-sm"
                  >
                    <p>{entry.comment}</p>
                    <p className="text-xs text-muted-foreground">
                      {entry.author?.name ?? entry.authorId} ·{" "}
                      {formatSiteDateTime(entry.createdAt)}
                    </p>
                  </li>
                ))}
                {(finding.comments ?? []).length === 0 ? (
                  <li className="text-sm text-muted-foreground">
                    No comments have been added yet.
                  </li>
                ) : null}
              </ol>

              {onAddComment ? (
                <div className="grid gap-2">
                  <Label htmlFor="finding-comment">Add a comment</Label>
                  <Input
                    id="finding-comment"
                    value={comment ?? ""}
                    onChange={(event) => onCommentChange?.(event.target.value)}
                    placeholder="Share an observation with the participants"
                  />
                  <div>
                    <Button
                      type="button"
                      size="sm"
                      disabled={commentBusy || !comment?.trim()}
                      onClick={onAddComment}
                    >
                      {commentBusy ? "Adding…" : "Add comment"}
                    </Button>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {tab === "history" ? (
          renderFlowTrace ? (
            <>{renderFlowTrace()}</>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle as="h3">Workflow history</CardTitle>
                  <CardDescription>
                    Every transition with its actor, timestamp, and comment.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ol className="flex flex-col gap-3">
                    {(finding.workflowEvents ?? []).map((event) => (
                      <li
                        key={event.id}
                        className="border-l-2 border-border pl-3 text-sm"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-medium">{event.action}</p>
                          {event.fromStatus ? (
                            <span className="inline-flex flex-wrap items-center gap-1">
                              <StatusBadge status={event.fromStatus} />
                              <span
                                aria-hidden="true"
                                className="text-xs text-muted-foreground"
                              >
                                →
                              </span>
                              <StatusBadge status={event.toStatus} />
                            </span>
                          ) : null}
                        </div>
                        {event.comment ? (
                          <p className="text-muted-foreground">
                            {event.comment}
                          </p>
                        ) : null}
                        <p className="text-xs text-muted-foreground">
                          {formatSiteDateTime(event.createdAt)}
                          {event.createdBy?.name
                            ? ` · ${event.createdBy.name}`
                            : ""}
                        </p>
                      </li>
                    ))}
                    {(finding.workflowEvents ?? []).length === 0 ? (
                      <li className="text-sm text-muted-foreground">
                        No workflow events recorded yet.
                      </li>
                    ) : null}
                  </ol>
                </CardContent>
              </Card>

              <TargetHistoryCard entries={finding.targetHistory} />
            </>
          )
        ) : null}
      </div>
    </div>
  )
}
