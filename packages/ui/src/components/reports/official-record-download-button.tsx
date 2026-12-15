"use client"

import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/toast"
import { errorMessage } from "@workspace/hse/api-errors"
import { downloadOfficialFindingRecord } from "@workspace/hse/reports-service"

export function OfficialRecordDownloadButton({
  findingId,
  recordNumber,
}: {
  findingId: string
  recordNumber: string
}) {
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  async function download() {
    setPending(true)
    setError(null)
    try {
      const filename = await downloadOfficialFindingRecord(
        findingId,
        recordNumber
      )
      toast.success("Official record downloaded", filename)
    } catch (cause) {
      const message = errorMessage(
        cause,
        "Unable to download the official record."
      )
      setError(message)
      toast.error("Official record was not downloaded", message)
    } finally {
      setPending(false)
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() => void download()}
      >
        {pending ? "Creating official PDF…" : "Official PDF"}
      </Button>
      {error ? (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      ) : null}
    </span>
  )
}
