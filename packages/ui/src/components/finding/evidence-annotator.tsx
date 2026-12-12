"use client"

import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/alert"
import { getDownloadLink } from "@workspace/hse/files-service"
import { AnnotationCanvas } from "./annotation-canvas"
import type { AnnotationValue, EvidenceAttachment } from "./types"

type EvidenceAnnotatorProps = {
  attachment: EvidenceAttachment
  /** Stores the strokes with the attachment. */
  onSave: (
    attachmentId: string,
    strokes: AnnotationValue["strokes"],
  ) => Promise<unknown>
  onClose: () => void
}

/**
 * The photograph preview with the freehand annotation layer.
 *
 * The image is fetched through a short-lived signed link, so the browser never
 * holds a permanent URL for a private object. The strokes are stored with the
 * attachment and the original photograph is never replaced.
 */
export function EvidenceAnnotator({
  attachment,
  onSave,
  onClose,
}: EvidenceAnnotatorProps) {
  const [imageUrl, setImageUrl] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [value, setValue] = React.useState<AnnotationValue>(
    attachment.annotations ?? { strokes: [] },
  )

  React.useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    void getDownloadLink(attachment.fileId)
      .then(({ url }) => {
        if (!cancelled) setImageUrl(url)
      })
      .catch(() => {
        if (!cancelled) {
          setError("The photograph could not be loaded for preview.")
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [attachment.fileId])

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      await onSave(attachment.id, value.strokes)
      onClose()
    } catch {
      setError("The annotation was not saved.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="border-border flex flex-col gap-3 border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-medium">
          Preview and annotate — {attachment.file?.originalName ?? "evidence"}
        </h4>
        <Button type="button" size="sm" variant="ghost" onClick={onClose}>
          Close preview
        </Button>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>The preview is unavailable</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {loading ? (
        <p className="text-muted-foreground text-sm">Loading the photograph…</p>
      ) : imageUrl ? (
        <AnnotationCanvas
          imageUrl={imageUrl}
          alt={attachment.file?.originalName ?? "Evidence photograph"}
          value={value}
          onChange={setValue}
          disabled={saving}
        />
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" disabled={saving} onClick={() => void handleSave()}>
          {saving ? "Saving…" : "Save annotations"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={saving}
          onClick={() => setValue({ strokes: [] })}
        >
          Clear annotations
        </Button>
        <span className="text-muted-foreground text-xs">
          The original photograph is never changed. The marks are stored with the
          attachment and redrawn on top of it.
        </span>
      </div>
    </div>
  )
}
