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
  downloadInsightsReport,
  previewInsightsReport,
  type FindingsInsightsDataset,
  type FindingsReportFormat,
  type FindingsReportQuery,
  type ReportInsightKind,
} from "@workspace/hse/reports-service"

const TITLES: Record<ReportInsightKind, string> = {
  "management-summary": "Management Summary",
  "executive-dashboard": "Executive Dashboard Report",
  "monthly-hse": "Monthly HSE Report",
}

export function InsightsReports({
  kind,
  query,
}: {
  kind: ReportInsightKind
  query: FindingsReportQuery
}) {
  const [month, setMonth] = React.useState("")
  const [dataset, setDataset] = React.useState<FindingsInsightsDataset | null>(
    null
  )
  const [pending, setPending] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const requiresMonth = kind === "monthly-hse"

  async function loadPreview() {
    setPending("preview")
    setError(null)
    try {
      setDataset(
        await previewInsightsReport(kind, {
          ...query,
          month: requiresMonth ? month : undefined,
        })
      )
    } catch (cause) {
      setError(errorMessage(cause, "Unable to preview the report."))
    } finally {
      setPending(null)
    }
  }

  async function download(format: FindingsReportFormat) {
    setPending(format)
    setError(null)
    try {
      const filename = await downloadInsightsReport(
        kind,
        { ...query, month: requiresMonth ? month : undefined },
        format
      )
      toast.success("Report downloaded", filename)
    } catch (cause) {
      setError(errorMessage(cause, "Unable to download the report."))
    } finally {
      setPending(null)
    }
  }

  const kpis = dataset
    ? [
        ["New findings", dataset.kpis.newFindings],
        ["Closed", dataset.kpis.closed],
        ["Open", dataset.kpis.open],
        ["Overdue", dataset.kpis.overdue],
        ["Pending approval", dataset.kpis.pendingApproval],
        ["Awaiting response", dataset.kpis.awaitingResponse],
        ["Pending verification", dataset.kpis.pendingVerification],
        ["Extended", dataset.kpis.extended],
        ["Investigation required", dataset.kpis.investigationRequired],
        ["Closure rate", `${dataset.kpis.closureRate}%`],
        ["Average days to close", dataset.kpis.averageDaysToClose],
      ]
    : []

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle as="h2">{TITLES[kind]}</CardTitle>
          <CardDescription>
            Uses the same scoped dataset and filters as the register. Select
            Preview before downloading the PDF or Excel version.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-2">
          {requiresMonth ? (
            <div className="grid gap-2">
              <Label htmlFor="insights-month">Reporting month</Label>
              <Input
                id="insights-month"
                type="month"
                value={month}
                onChange={(event) => setMonth(event.target.value)}
              />
            </div>
          ) : null}
          <Button
            disabled={pending !== null || (requiresMonth && !month)}
            onClick={() => void loadPreview()}
          >
            {pending === "preview" ? "Preparing preview…" : "Preview report"}
          </Button>
          <Button
            variant="outline"
            disabled={!dataset || pending !== null}
            onClick={() => void download("pdf")}
          >
            {pending === "pdf" ? "Creating PDF…" : "Download PDF"}
          </Button>
          <Button
            variant="outline"
            disabled={!dataset || pending !== null}
            onClick={() => void download("xlsx")}
          >
            {pending === "xlsx" ? "Creating Excel…" : "Download Excel"}
          </Button>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Report request failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {dataset ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle as="h2">Key performance indicators</CardTitle>
              <CardDescription>{dataset.period.label}</CardDescription>
              <CardAction>
                <Badge variant="secondary">
                  {dataset.kpis.newFindings} new findings
                </Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {kpis.map(([label, value]) => (
                <div key={label} className="border p-3">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="mt-1 text-xl font-semibold">{value}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            {Object.entries(dataset.breakdowns).map(([dimension, entries]) => (
              <Card key={dimension}>
                <CardHeader>
                  <CardTitle as="h3" className="capitalize">
                    By {dimension}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Value</TableHead>
                        <TableHead>Count</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {entries.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={2}>No data</TableCell>
                        </TableRow>
                      ) : (
                        entries.slice(0, 8).map((entry) => (
                          <TableRow key={entry.label}>
                            <TableCell>{entry.label}</TableCell>
                            <TableCell>{entry.count}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle as="h3">Monthly trend</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Period</TableHead>
                    <TableHead>New findings</TableHead>
                    <TableHead>Closed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dataset.trend.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3}>No data</TableCell>
                    </TableRow>
                  ) : (
                    dataset.trend.map((entry) => (
                      <TableRow key={entry.period}>
                        <TableCell>{entry.period}</TableCell>
                        <TableCell>{entry.newFindings}</TableCell>
                        <TableCell>{entry.closed}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle as="h3">Overdue findings</CardTitle>
              <CardDescription>
                Top {dataset.queues.overdue.length} records by target date
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Record No.</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead>Days open</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dataset.queues.overdue.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5}>No overdue findings</TableCell>
                    </TableRow>
                  ) : (
                    dataset.queues.overdue.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell>{entry.recordNumber}</TableCell>
                        <TableCell>{entry.status}</TableCell>
                        <TableCell>{entry.owner}</TableCell>
                        <TableCell>
                          {formatSiteDateTime(entry.targetDateTime)}
                        </TableCell>
                        <TableCell>{entry.daysOpen}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  )
}
