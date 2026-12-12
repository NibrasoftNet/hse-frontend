"use client"

import * as React from "react"
import { cn } from "cn"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/alert"
import { EvidenceAnnotator } from "./evidence-annotator"
import type { AnnotationValue, EvidenceAttachment } from "./types"

export type EvidencePurpose = "RESPONSE_EVIDENCE" | "INVESTIGATION_REPORT"

export const EVIDENCE_ACCEPT =
  "image/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"

function formatSize(size?: number | null): string {
  if (!size || size < 0) return "—"
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function attachmentPurposeLabel(purpose: string): string {
  return purpose === "INVESTIGATION_REPORT"
    ? "Investigation report"
    : purpose === "RESPONSE_EVIDENCE_UPDATE"
      ? "Added evidence"
      : "General evidence"
}

type EvidenceManagerProps = {
  attachments: EvidenceAttachment[]
  /** Uploads one file and resolves once the attachment is stored. */
  onUpload: (file: File) => Promise<unknown>
  /** Opens the signed download link for an attachment. */
  onDownload: (attachment: EvidenceAttachment) => Promise<void>
  /** Marks the upload as the investigation report rather than general evidence. */
  onMarkAsInvestigationReport?: (attachmentId: string) => void
  /**
   * Stores the freehand marks drawn over a photograph. Without it the
   * annotator is not offered and the photographs are read-only.
   */
  onSaveAnnotations?: (
    attachmentId: string,
    strokes: AnnotationValue["strokes"],
  ) => Promise<unknown>
  investigationReportFileId?: string | null
  readOnly?: boolean
  /** Hides the general evidence upload and only accepts the report. */
  investigationReportOnly?: boolean
  emptyMessage?: string
}

/**
 * Uploads, previews, and downloads the evidence attached to a finding.
 *
 * The upload progress is reported by the caller because the transport is the
 * generated API client, which does not expose an upload progress event. A
 * failed upload keeps the file in the retry queue so the user can try again
 * without re-selecting it.
 */
export function EvidenceManager({
  attachments,
  onUpload,
  onDownload,
  onMarkAsInvestigationReport,
  onSaveAnnotations,
  investigationReportFileId,
  readOnly,
  investigationReportOnly,
  emptyMessage = "No evidence has been attached yet.",
}: EvidenceManagerProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const [pending, setPending] = React.useState<{
    file: File
    status: "uploading" | "failed"
    message?: string
  }[]>([])
  const [downloadError, setDownloadError] = React.useState<string | null>(null)
  const [busyDownloadId, setBusyDownloadId] = React.useState<string | null>(null)
  const [annotatingId, setAnnotatingId] = React.useState<string | null>(null)

  const upload = React.useCallback(
    async (file: File) => {
      setPending((current) => [
        ...current.filter((entry) => entry.file !== file),
        { file, status: "uploading" },
      ])
      try {
        await onUpload(file)
        setPending((current) => current.filter((entry) => entry.file !== file))
      } catch (error) {
        const message =
          error && typeof error === "object" && "message" in error
            ? String((error as { message?: unknown }).message)
            : "The upload failed."
        setPending((current) =>
          current.map((entry) =>
            entry.file === file ? { ...entry, status: "failed", message } : entry,
          ),
        )
      }
    },
    [onUpload],
  )

  const handleFiles = (files: FileList | null) => {
    if (!files || readOnly) return
    for (const file of Array.from(files)) {
      void upload(file)
    }
    if (inputRef.current) inputRef.current.value = ""
  }

  const handleDownload = async (attachment: EvidenceAttachment) => {
    setDownloadError(null)
    setBusyDownloadId(attachment.id)
    try {
      await onDownload(attachment)
    } catch (error) {
      setDownloadError(
        error && typeof error === "object" && "message" in error
          ? String((error as { message?: unknown }).message)
          : "The file could not be downloaded.",
      )
    } finally {
      setBusyDownloadId(null)
    }
  }

  const isImage = (attachment: EvidenceAttachment) =>
    attachment.file?.mimeType?.startsWith("image/") ?? false

  return (
    <div className="flex flex-col gap-4">
      {downloadError ? (
        <Alert variant="destructive">
          <AlertTitle>Download unavailable</AlertTitle>
          <AlertDescription>{downloadError}</AlertDescription>
        </Alert>
      ) : null}

      {!readOnly ? (
        <div className="flex flex-col gap-2">
          <label
            htmlFor="evidence-upload"
            className="text-sm font-medium"
          >
            {investigationReportOnly
              ? "Investigation report (mandatory)"
              : "Attach evidence"}
          </label>
          <input
            id="evidence-upload"
            ref={inputRef}
            type="file"
            multiple={!investigationReportOnly}
            accept={EVIDENCE_ACCEPT}
            aria-describedby="evidence-upload-help"
            onChange={(event) => handleFiles(event.target.files)}
            className="border-input file:bg-muted file:border-0 file:mr-3 file:px-3 file:py-1.5 file:text-sm file:font-medium w-full rounded-none border text-sm"
          />
          <p id="evidence-upload-help" className="text-muted-foreground text-xs">
            Images, PDF, and Office documents up to 20 MB. Every file is stored
            in the private object storage and is only reachable through a
            short-lived signed link.
          </p>
        </div>
      ) : null}

      {pending.length > 0 ? (
        <ul className="flex flex-col gap-2" aria-label="Uploads in progress">
          {pending.map((entry) => (
            <li
              key={entry.file.name}
              className="border-border flex items-center gap-3 border px-3 py-2 text-sm"
            >
              <span className="flex-1 truncate">{entry.file.name}</span>
              {entry.status === "uploading" ? (
                <span className="text-muted-foreground">Uploading…</span>
              ) : (
                <>
                  <span className="text-destructive text-xs">
                    {entry.message ?? "Upload failed."}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void upload(entry.file)}
                  >
                    Retry
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setPending((current) =>
                        current.filter((item) => item.file !== entry.file),
                      )
                    }
                  >
                    Remove
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      {attachments.length === 0 ? (
        <p className="text-muted-foreground text-sm">{emptyMessage}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2" aria-label="Attached evidence">
          {attachments.map((attachment) => (
            <li
              key={attachment.id}
              className={cn(
                "border-border flex flex-col gap-2 border p-3 text-sm",
                investigationReportFileId === attachment.fileId &&
                  "border-primary",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium break-words">
                  {attachment.file?.originalName ?? 'Evidence file'}
                </span>
                <Badge variant="secondary">
                  {attachmentPurposeLabel(attachment.purpose)}
                </Badge>
              </div>

              {investigationReportFileId === attachment.fileId ? (
                <Badge variant="default">Investigation report</Badge>
              ) : null}

              <p className="text-muted-foreground text-xs">
                {attachment.file?.mimeType} · {formatSize(attachment.file?.size)}
              </p>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busyDownloadId === attachment.id}
                  onClick={() => void handleDownload(attachment)}
                >
                  {busyDownloadId === attachment.id ? 'Opening…' : 'Download'}
                </Button>
                {isImage(attachment) && onSaveAnnotations ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-expanded={annotatingId === attachment.id}
                    onClick={() =>
                      setAnnotatingId((current) =>
                        current === attachment.id ? null : attachment.id,
                      )
                    }
                  >
                    {annotatingId === attachment.id
                      ? 'Hide preview'
                      : 'Preview and annotate'}
                  </Button>
                ) : null}
                {!readOnly &&
                onMarkAsInvestigationReport &&
                investigationReportFileId !== attachment.fileId ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      onMarkAsInvestigationReport(attachment.fileId)
                    }
                  >
                    Use as investigation report
                  </Button>
                ) : null}
              </div>

              {isImage(attachment) && !onSaveAnnotations ? (
                <p className="text-muted-foreground text-xs">
                  Open the file to preview the photograph.
                </p>
              ) : null}

              {annotatingId === attachment.id && onSaveAnnotations ? (
                <EvidenceAnnotator
                  attachment={attachment}
                  onSave={onSaveAnnotations}
                  onClose={() => setAnnotatingId(null)}
                />
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export type PendingEvidenceFile = {
  file: File
  purpose: EvidencePurpose
}

type ResponseEvidencePickerProps = {
  /** The evidence already stored on the response. */
  attachments: EvidenceAttachment[]
  /** The files the responder selected but has not submitted yet. */
  pendingFiles: PendingEvidenceFile[]
  /** Called when the responder selects files for a purpose. */
  onSelect: (files: File[], purpose: EvidencePurpose) => void
  /** Called when the responder removes a selected file. */
  onRemove: (file: File, purpose: EvidencePurpose) => void
  onDownload: (attachment: EvidenceAttachment) => Promise<void>
  /** Shows the mandatory investigation-report upload. */
  investigationRequired: boolean
  disabled?: boolean
}

/**
 * The evidence picker used by the response form.
 *
 * The general supporting evidence and the investigation report are separate
 * selections because only the report satisfies the investigation gate.
 */
export function ResponseEvidencePicker({
  attachments,
  pendingFiles,
  onSelect,
  onRemove,
  onDownload,
  investigationRequired,
  disabled,
}: ResponseEvidencePickerProps) {
  const evidenceInputRef = React.useRef<HTMLInputElement | null>(null)
  const reportInputRef = React.useRef<HTMLInputElement | null>(null)
  const [downloadError, setDownloadError] = React.useState<string | null>(null)
  const [busyDownloadId, setBusyDownloadId] = React.useState<string | null>(null)

  const evidenceFiles = pendingFiles.filter(
    (entry) => entry.purpose === "RESPONSE_EVIDENCE",
  )
  const reportFiles = pendingFiles.filter(
    (entry) => entry.purpose === "INVESTIGATION_REPORT",
  )

  const handleDownload = async (attachment: EvidenceAttachment) => {
    setDownloadError(null)
    setBusyDownloadId(attachment.id)
    try {
      await onDownload(attachment)
    } catch (error) {
      setDownloadError(
        error && typeof error === "object" && "message" in error
          ? String((error as { message?: unknown }).message)
          : "The file could not be downloaded.",
      )
    } finally {
      setBusyDownloadId(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {downloadError ? (
        <Alert variant="destructive">
          <AlertTitle>Download unavailable</AlertTitle>
          <AlertDescription>{downloadError}</AlertDescription>
        </Alert>
      ) : null}

      {investigationRequired ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="investigation-report" className="text-sm font-medium">
            Investigation report (mandatory)
          </label>
          <input
            id="investigation-report"
            ref={reportInputRef}
            type="file"
            disabled={disabled}
            accept={EVIDENCE_ACCEPT}
            aria-describedby="investigation-report-help"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [])
              if (files.length > 0) onSelect(files, "INVESTIGATION_REPORT")
              if (reportInputRef.current) reportInputRef.current.value = ""
            }}
            className="border-input file:bg-muted file:border-0 file:mr-3 file:px-3 file:py-1.5 file:text-sm file:font-medium w-full rounded-none border text-sm"
          />
          <p
            id="investigation-report-help"
            className="text-muted-foreground text-xs"
          >
            Only this file satisfies the investigation requirement. General
            supporting evidence cannot replace it.
          </p>
          {reportFiles.length > 0 ? (
            <ul className="flex flex-col gap-2" aria-label="Selected report">
              {reportFiles.map((entry) => (
                <li
                  key={entry.file.name}
                  className="border-border flex items-center gap-3 border px-3 py-2 text-sm"
                >
                  <span className="flex-1 truncate">{entry.file.name}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={disabled}
                    onClick={() =>
                      onRemove(entry.file, "INVESTIGATION_REPORT")
                    }
                  >
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <label htmlFor="response-evidence" className="text-sm font-medium">
          Supporting evidence
        </label>
        <input
          id="response-evidence"
          ref={evidenceInputRef}
          type="file"
          multiple
          disabled={disabled}
          accept={EVIDENCE_ACCEPT}
          aria-describedby="response-evidence-help"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? [])
            if (files.length > 0) onSelect(files, "RESPONSE_EVIDENCE")
            if (evidenceInputRef.current) evidenceInputRef.current.value = ""
          }}
          className="border-input file:bg-muted file:border-0 file:mr-3 file:px-3 file:py-1.5 file:text-sm file:font-medium w-full rounded-none border text-sm"
        />
        <p id="response-evidence-help" className="text-muted-foreground text-xs">
          Images, PDF, and Office documents up to 20 MB.
        </p>
        {evidenceFiles.length > 0 ? (
          <ul className="flex flex-col gap-2" aria-label="Selected evidence">
            {evidenceFiles.map((entry) => (
              <li
                key={entry.file.name}
                className="border-border flex items-center gap-3 border px-3 py-2 text-sm"
              >
                <span className="flex-1 truncate">{entry.file.name}</span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={disabled}
                  onClick={() => onRemove(entry.file, "RESPONSE_EVIDENCE")}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {attachments.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2" aria-label="Stored evidence">
          {attachments.map((attachment) => (
            <li
              key={attachment.id}
              className="border-border flex flex-col gap-2 border p-3 text-sm"
            >
              <span className="font-medium break-words">
                {attachment.file?.originalName ?? 'Evidence file'}
              </span>
              <Badge variant="secondary">
                {attachmentPurposeLabel(attachment.purpose)}
              </Badge>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busyDownloadId === attachment.id}
                onClick={() => void handleDownload(attachment)}
              >
                {busyDownloadId === attachment.id ? 'Opening…' : 'Download'}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
