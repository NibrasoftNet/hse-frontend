"use client"

import * as React from "react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/alert"
import { formatSiteDateTime } from "@workspace/ui/lib/site-time"
import { StatusBadge } from "./status-badge"
import type {
  FindingResponseAttachment,
  ResponseRevision,
} from "./types"

type ResponseRevisionsProps = {
  revisions: ResponseRevision[]
  /** The evidence submitted with each revision. */
  attachments: FindingResponseAttachment[]
  onDownload: (attachment: FindingResponseAttachment) => Promise<void>
}

/**
 * The corrective and preventive actions with the evidence of every revision.
 *
 * A returned response produces a second revision. The revisions are listed
 * separately so a verifier can tell the original submission from the revision
 * that followed the return.
 */
export function ResponseRevisions({
  revisions,
  attachments,
  onDownload,
}: ResponseRevisionsProps) {
  const [downloadError, setDownloadError] = React.useState<string | null>(null)
  const [busyId, setBusyId] = React.useState<string | null>(null)

  const handleDownload = async (attachment: FindingResponseAttachment) => {
    setDownloadError(null)
    setBusyId(attachment.id)
    try {
      await onDownload(attachment)
    } catch {
      setDownloadError("The file could not be downloaded.")
    } finally {
      setBusyId(null)
    }
  }

  if (revisions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Corrective and preventive actions</CardTitle>
          <CardDescription>
            The response of the assigned contractor appears here once it is
            submitted for verification.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            No response has been submitted for this finding yet.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {downloadError ? (
        <Alert variant="destructive">
          <AlertTitle>Download unavailable</AlertTitle>
          <AlertDescription>{downloadError}</AlertDescription>
        </Alert>
      ) : null}

      {revisions.map((revision, index) => {
        const revisionAttachments = attachments.filter(
          (attachment) => attachment.lifecycleId === revision.id,
        )
        // The revision number counts the responses alone: the first response
        // of a finding is revision 1.
        const revisionNumber = revision.revisionNumber ?? index + 1

        return (
          <Card key={revision.id}>
            <CardHeader>
              <CardTitle>Response revision {revisionNumber}</CardTitle>
              <CardDescription>
                Submitted {formatSiteDateTime(revision.submittedAt)}
                {revision.submittedBy?.name
                  ? ` by ${revision.submittedBy.name}`
                  : ''}
                {revisionNumber > 1
                  ? ' — this revision follows a returned response.'
                  : ''}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={revision.status} />
                {revision.investigationReportFileId ? (
                  <Badge variant="default">Investigation report attached</Badge>
                ) : null}
              </div>

              <dl>
                <div className="grid gap-0.5 border-b py-2 sm:grid-cols-[220px_1fr] sm:gap-3">
                  <dt className="text-muted-foreground text-xs">
                    Corrective action
                  </dt>
                  <dd className="text-sm break-words">
                    {revision.correctiveAction ?? '—'}
                  </dd>
                </div>
                <div className="grid gap-0.5 border-b py-2 sm:grid-cols-[220px_1fr] sm:gap-3">
                  <dt className="text-muted-foreground text-xs">
                    Preventive action
                  </dt>
                  <dd className="text-sm break-words">
                    {revision.preventiveAction ?? '—'}
                  </dd>
                </div>
                <div className="grid gap-0.5 border-b py-2 sm:grid-cols-[220px_1fr] sm:gap-3">
                  <dt className="text-muted-foreground text-xs">
                    Completion date and time
                  </dt>
                  <dd className="text-sm">
                    {formatSiteDateTime(revision.completionTime)}
                  </dd>
                </div>
                <div className="grid gap-0.5 py-2 sm:grid-cols-[220px_1fr] sm:gap-3">
                  <dt className="text-muted-foreground text-xs">
                    Supervisor signature
                  </dt>
                  <dd className="text-sm break-words">
                    {revision.supervisorSignature ? (
                      revision.supervisorSignature.startsWith('data:') ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={revision.supervisorSignature}
                          alt="Supervisor signature"
                          className="h-16 w-auto border bg-white"
                        />
                      ) : (
                        revision.supervisorSignature
                      )
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
              </dl>

              {revisionAttachments.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <h4 className="text-sm font-medium">
                    Evidence submitted with this revision
                  </h4>
                  <ul
                    className="grid gap-3 sm:grid-cols-2"
                    aria-label={`Evidence of revision ${revisionNumber}`}
                  >
                    {revisionAttachments.map((attachment) => (
                      <li
                        key={attachment.id}
                        className="border-border flex flex-col gap-2 border p-3 text-sm"
                      >
                        <span className="font-medium break-words">
                          {attachment.file?.originalName ?? 'Evidence file'}
                        </span>
                        <Badge variant="secondary">
                          {attachment.purpose === 'INVESTIGATION_REPORT'
                            ? 'Investigation report'
                            : 'General evidence'}
                        </Badge>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyId === attachment.id}
                          onClick={() => void handleDownload(attachment)}
                        >
                          {busyId === attachment.id ? 'Opening…' : 'Download'}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
