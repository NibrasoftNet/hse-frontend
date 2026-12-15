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
import {
  formatSiteDateTime,
  siteDateToEndOfDayIso,
  siteLocalToIso,
} from "@workspace/ui/lib/site-time"
import { errorMessage } from "@workspace/hse/api-errors"
import { useFindingFormOptions } from "@workspace/hse/use-master-data"
import {
  downloadFindingsReport,
  downloadOfficialFindingRecord,
  previewFindingsReport,
  type FindingsReportColumnKey,
  type FindingsReportDataset,
  type FindingsReportFormat,
  type FindingsReportQuery,
  type FindingsReportRow,
  type ReportInsightKind,
} from "@workspace/hse/reports-service"
import { InsightsReports } from "./insights-reports"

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

const REPORT_COLUMNS: Array<{
  key: FindingsReportColumnKey
  label: string
}> = [
  { key: "recordNumber", label: "Record No." },
  { key: "findingDateTime", label: "Date Raised" },
  { key: "findingType", label: "Finding Type" },
  { key: "category", label: "Hazard Category" },
  { key: "place", label: "Place of Finding" },
  { key: "contractor", label: "Contractor" },
  { key: "targetDateTime", label: "Target Date" },
  { key: "status", label: "Status" },
  { key: "daysOpen", label: "Days Open" },
  { key: "observer", label: "Recorded By" },
  { key: "approver", label: "Approver" },
]

const ALL_COLUMNS = REPORT_COLUMNS.map((column) => column.key)

export function FindingsReports() {
  const [tab, setTab] = React.useState<ReportInsightKind | "register">(
    "register"
  )
  const { options, isLoading: optionsLoading } = useFindingFormOptions()
  const [search, setSearch] = React.useState("")
  const [status, setStatus] = React.useState("")
  const [classification, setClassification] = React.useState("")
  const [projectId, setProjectId] = React.useState("")
  const [areaId, setAreaId] = React.useState("")
  const [categoryId, setCategoryId] = React.useState("")
  const [contractorId, setContractorId] = React.useState("")
  const [dateFrom, setDateFrom] = React.useState("")
  const [dateTo, setDateTo] = React.useState("")
  const [columns, setColumns] =
    React.useState<FindingsReportColumnKey[]>(ALL_COLUMNS)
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
      projectId: projectId ? [projectId] : undefined,
      areaId: areaId ? [areaId] : undefined,
      categoryId: categoryId ? [categoryId] : undefined,
      contractorId: contractorId ? [contractorId] : undefined,
      findingDateFrom: dateFrom
        ? siteLocalToIso(`${dateFrom}T00:00`)
        : undefined,
      findingDateTo: dateTo ? siteDateToEndOfDayIso(dateTo) : undefined,
      columns: columns.length === ALL_COLUMNS.length ? undefined : columns,
    }),
    [
      search,
      status,
      classification,
      projectId,
      areaId,
      categoryId,
      contractorId,
      dateFrom,
      dateTo,
      columns,
    ]
  )

  const insightsQuery = React.useMemo(() => {
    const { columns: _columns, ...filters } = query
    return filters
  }, [query])

  function resetFilters() {
    setSearch("")
    setStatus("")
    setClassification("")
    setProjectId("")
    setAreaId("")
    setCategoryId("")
    setContractorId("")
    setDateFrom("")
    setDateTo("")
    setColumns(ALL_COLUMNS)
    setDataset(null)
    setError(null)
  }

  async function loadPreview() {
    if (columns.length === 0) {
      setError("Select at least one report column.")
      return
    }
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
      <div
        role="tablist"
        aria-label="Report types"
        className="flex flex-wrap gap-1 border-b"
      >
        {(
          [
            ["register", "Findings Register"],
            ["management-summary", "Management Summary"],
            ["executive-dashboard", "Executive Dashboard"],
            ["monthly-hse", "Monthly HSE"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            className={`border-b-2 px-3 py-2 text-xs font-medium ${
              tab === value
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground"
            }`}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab !== "register" ? (
        <InsightsReports kind={tab} query={insightsQuery} />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle as="h2">Findings report</CardTitle>
              <CardDescription>
                Preview the scoped register, then download a real Excel workbook
                or PDF. Exports use your role and organization scope and are
                recorded in the audit trail.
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
                <div className="grid gap-2">
                  <Label htmlFor="report-project">Project</Label>
                  <select
                    id="report-project"
                    className="h-8 border border-input bg-background px-2 text-xs"
                    value={projectId}
                    onChange={(event) => setProjectId(event.target.value)}
                  >
                    <option value="">All projects</option>
                    {options.projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="report-area">Area</Label>
                  <select
                    id="report-area"
                    className="h-8 border border-input bg-background px-2 text-xs"
                    value={areaId}
                    onChange={(event) => setAreaId(event.target.value)}
                  >
                    <option value="">All areas</option>
                    {options.areas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="report-category">Hazard category</Label>
                  <select
                    id="report-category"
                    className="h-8 border border-input bg-background px-2 text-xs"
                    value={categoryId}
                    onChange={(event) => setCategoryId(event.target.value)}
                  >
                    <option value="">All categories</option>
                    {options.categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="report-contractor">Contractor</Label>
                  <select
                    id="report-contractor"
                    className="h-8 border border-input bg-background px-2 text-xs"
                    value={contractorId}
                    onChange={(event) => setContractorId(event.target.value)}
                  >
                    <option value="">All contractors</option>
                    {options.contractors.map((contractor) => (
                      <option key={contractor.id} value={contractor.id}>
                        {contractor.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="report-date-from">Finding date from</Label>
                  <Input
                    id="report-date-from"
                    type="date"
                    value={dateFrom}
                    onChange={(event) => setDateFrom(event.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="report-date-to">Finding date to</Label>
                  <Input
                    id="report-date-to"
                    type="date"
                    value={dateTo}
                    onChange={(event) => setDateTo(event.target.value)}
                  />
                </div>
                <details className="md:col-span-3">
                  <summary className="cursor-pointer text-xs font-medium">
                    Report columns ({columns.length} selected)
                  </summary>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {REPORT_COLUMNS.map((column) => (
                      <label
                        key={column.key}
                        className="flex items-center gap-2 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={columns.includes(column.key)}
                          onChange={(event) =>
                            setColumns((current) =>
                              event.target.checked
                                ? [...current, column.key]
                                : current.filter((key) => key !== column.key)
                            )
                          }
                        />
                        {column.label}
                      </label>
                    ))}
                  </div>
                </details>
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
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={pending !== null}
                    onClick={resetFilters}
                  >
                    Reset filters
                  </Button>
                  {optionsLoading ? (
                    <span className="text-xs text-muted-foreground">
                      Loading filter values…
                    </span>
                  ) : null}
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
        </>
      )}
    </div>
  )
}
