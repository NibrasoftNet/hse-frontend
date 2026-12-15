"use client"

import * as React from "react"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { toast } from "@workspace/ui/components/toast"
import { formatSiteDateTime } from "@workspace/ui/lib/site-time"
import { errorMessage } from "@workspace/hse/api-errors"
import {
  downloadFindingsReport,
  downloadOfficialFindingRecord,
  previewFindingsReport,
  type FindingsReportDataset,
  type FindingsReportFormat,
  type FindingsReportQuery,
  type FindingsReportRow,
} from "@workspace/hse/reports-service"

const FINDING_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "RETURNED",
  "REJECTED",
  "AWAITING_RESPONSE",
  "RESPONSE_SUBMITTED",
  "UNDER_VERIFICATION",
  "VERIFIED_RETURNED",
  "EXTENDED",
  "CLOSED",
  "WITHDRAWN",
] as const

export function FindingsReports() {
  const [search, setSearch] = React.useState("")
  const [status, setStatus] = React.useState("")
  const [classification, setClassification] = React.useState("")
  const [dataset, setDataset] = React.useState<FindingsReportDataset | null>(
    null
  )
  const [pending, setPending] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  const query = React.useMemo<FindingsReportQuery>(
    () => ({
      search: search.trim() || undefined,
      status: status ? [status] : undefined,
      classification: classification ? [classification] : undefined,
    }),
    [search, status, classification]
  )

  async function loadPreview() {
    setPending("preview")
    setError(null)
    try {
      setDataset(await previewFindingsReport(query))
    } catch (cause) {
      setError(errorMessage(cause, "Unable to preview the report."))
    } finally {
      setPending(null)
    }
  }

  async function exportRegister(format: FindingsReportFormat) {
    setPending(format)
    setError(null)
    try {
      const filename = await downloadFindingsReport(query, format)
      toast.success("Report downloaded", filename)
    } catch (cause) {
      setError(errorMessage(cause, "Unable to download the report."))
    } finally {
      setPending(null)
    }
  }

  async function exportOfficial(row: FindingsReportRow) {
    setPending(row.id)
    setError(null)
    try {
      const filename = await downloadOfficialFindingRecord(
        row.id,
        row.recordNumber
      )
      toast.success("Official record downloaded", filename)
    } catch (cause) {
      setError(errorMessage(cause, "Unable to download the official record."))
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle as="h2">Findings report</CardTitle>
          <CardDescription>
            Preview the scoped register, then download a real Excel workbook or
            PDF. Exports use your role and organization scope and are recorded
            in the audit trail.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4 md:grid-cols-3"
            onSubmit={(event) => {
              event.preventDefault()
              void loadPreview()
            }}
          >
            <div className="grid gap-2">
              <Label htmlFor="report-search">Search</Label>
              <Input
                id="report-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Record number, place, type or finding text"
                maxLength={200}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="report-status">Status</Label>
              <select
                id="report-status"
                className="h-8 border border-input bg-background px-2 text-xs"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="">All statuses</option>
                {FINDING_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="report-classification">Classification</Label>
              <select
                id="report-classification"
                className="h-8 border border-input bg-background px-2 text-xs"
                value={classification}
                onChange={(event) => setClassification(event.target.value)}
              >
                <option value="">Internal and external</option>
                <option value="EXTERNAL">External</option>
                <option value="INTERNAL">Internal</option>
              </select>
            </div>
            <div className="flex flex-wrap items-end gap-2 md:col-span-3">
              <Button type="submit" disabled={pending !== null}>
                {pending === "preview"
                  ? "Preparing preview…"
                  : "Preview report"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!dataset || pending !== null}
                onClick={() => void exportRegister("xlsx")}
              >
                {pending === "xlsx" ? "Creating Excel…" : "Download Excel"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!dataset || pending !== null}
                onClick={() => void exportRegister("pdf")}
              >
                {pending === "pdf" ? "Creating PDF…" : "Download PDF"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Report request failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div aria-live="polite" className="text-xs text-muted-foreground">
        {pending ? "The server is preparing the requested report…" : null}
      </div>

      {dataset ? (
        <Card>
          <CardHeader>
            <CardTitle as="h2">Preview</CardTitle>
            <CardDescription>
              Generated {formatSiteDateTime(dataset.generatedAt)} ·{" "}
              {dataset.timeZone}
            </CardDescription>
            <CardAction>
              <Badge variant="secondary">
                {dataset.total} matching records
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {dataset.previewTruncated ? (
              <p className="text-xs text-muted-foreground">
                The first {dataset.rows.length} records are shown here. The
                Excel and PDF downloads include all {dataset.total} matching
                records.
              </p>
            ) : null}
            <Table>
              <TableHeader>
                <TableRow>
                  {dataset.columns.map((column) => (
                    <TableHead key={column.key}>{column.label}</TableHead>
                  ))}
                  <TableHead>Official record</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dataset.rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={dataset.columns.length + 1}
                      className="py-8 text-center text-muted-foreground"
                    >
                      No findings match the selected filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  dataset.rows.map((row) => (
                    <TableRow key={row.id}>
                      {dataset.columns.map((column) => (
                        <TableCell key={column.key}>
                          {column.key === "findingDateTime" ||
                          column.key === "targetDateTime"
                            ? formatSiteDateTime(row[column.key])
                            : row[column.key]}
                        </TableCell>
                      ))}
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={pending !== null}
                          onClick={() => void exportOfficial(row)}
                        >
                          {pending === row.id
                            ? "Creating PDF…"
                            : "Official PDF"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Choose filters and select Preview report to see the records and
            official-record download actions.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
