"use client"

import * as React from "react"
import Link from "next/link"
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
import { Label } from "@workspace/ui/components/label"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { StatusBadge } from "@workspace/ui/components/finding/status-badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { formatSiteDate } from "@workspace/ui/lib/site-time"
import { errorMessage } from "@workspace/hse/api-errors"
import { useAuth } from "@workspace/hse/auth-context"
import { roleHasPermission } from "@workspace/hse/auth-client"
import {
  aggregateChartBreakdown,
  useAnalytics,
  type AnalyticsBreakdownEntry,
  type AnalyticsDimension,
  type AnalyticsKpis,
} from "@workspace/hse/analytics-service"
import { statusLabel } from "@workspace/hse/finding-status"
import { PERMISSIONS } from "@workspace/hse/permissions"
import { useFindingsList } from "@workspace/hse/use-findings"
import { useContractors, useProjects } from "@workspace/hse/use-master-data"

const CHARTS: Array<{
  dimension: AnalyticsDimension
  title: string
  noun: string
}> = [
  { dimension: "status", title: "Findings by status", noun: "statuses" },
  { dimension: "category", title: "Findings by category", noun: "categories" },
  { dimension: "area", title: "Findings by area", noun: "areas" },
  { dimension: "findingType", title: "Findings by type", noun: "types" },
]

type OperationsDashboardProps = {
  persona: "client" | "contractor"
  /** Prefix for finding detail links, for example /dashboard or /client-id. */
  basePath: string
  queuePath: string
}

type KpiCard = { label: string; value: number; tone?: "danger" | "success" }

export function OperationsDashboard({
  persona,
  basePath,
  queuePath,
}: OperationsDashboardProps) {
  const { role, session } = useAuth()
  const [projectId, setProjectId] = React.useState("")
  const [contractorId, setContractorId] = React.useState("")
  const [queuePage, setQueuePage] = React.useState(1)
  const projects = useProjects()
  const contractors = useContractors()
  const canApprove =
    persona === "client" && roleHasPermission(role, PERMISSIONS.approveFinding)
  const canCreate =
    persona === "client" && roleHasPermission(role, PERMISSIONS.createFinding)
  const query = React.useMemo(
    () => ({
      projectId: projectId || undefined,
      contractorId:
        persona === "client" && contractorId ? contractorId : undefined,
    }),
    [projectId, contractorId, persona]
  )
  const { kpis, charts } = useAnalytics(query)

  const action = canApprove
    ? {
        key: "approval",
        title: "Pending My Approval",
        statuses: ["SUBMITTED"],
        observerId: undefined,
        empty: "No findings are waiting for your approval.",
      }
    : persona === "contractor"
      ? {
          key: "contractor-action",
          title: "Awaiting My Action",
          statuses: ["AWAITING_RESPONSE", "VERIFIED_RETURNED"],
          observerId: undefined,
          empty: "No findings are waiting for your response.",
        }
      : {
          key: "verification",
          title: "Awaiting My Verification",
          statuses: ["RESPONSE_SUBMITTED", "UNDER_VERIFICATION"],
          observerId: session?.user.id,
          empty: "No responses are waiting for your verification.",
        }

  const queue = useFindingsList({
    page: queuePage,
    limit: 5,
    status: action.statuses,
    observerId: action.observerId,
    projectId: query.projectId ? [query.projectId] : undefined,
    contractorId: query.contractorId ? [query.contractorId] : undefined,
    sortBy: ["targetDateTime:ASC"],
  })

  React.useEffect(() => {
    setQueuePage(1)
  }, [query, action.key, action.observerId])

  const analyticsError = kpis.error ?? charts.error
  const loading = kpis.isLoading || charts.isLoading
  const breakdownRows = charts.data?.breakdown ?? []
  const hasFilters = Boolean(projectId || contractorId)

  function clearFilters() {
    setProjectId("")
    setContractorId("")
    setQueuePage(1)
  }

  function retry() {
    void Promise.all([kpis.refetch(), charts.refetch(), queue.refetch()])
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle as="h2">Operational overview</CardTitle>
          <CardDescription>
            Scoped KPIs, distributions, and the next records that need your
            attention. Dates and overdue badges use the site time zone.
          </CardDescription>
          <CardAction>
            <Button
              variant="outline"
              size="sm"
              onClick={retry}
              disabled={kpis.isFetching || charts.isFetching}
            >
              {kpis.isFetching || charts.isFetching ? "Refreshing…" : "Refresh"}
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
          <div className="grid gap-2">
            <Label htmlFor="dashboard-project">Project</Label>
            <select
              id="dashboard-project"
              className="h-9 w-full border border-input bg-background px-3 text-sm"
              value={projectId}
              onChange={(event) => setProjectId(event.target.value)}
            >
              <option value="">All projects</option>
              {(projects.data ?? []).map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>
          {persona === "client" ? (
            <div className="grid gap-2">
              <Label htmlFor="dashboard-contractor">Contractor</Label>
              <select
                id="dashboard-contractor"
                className="h-9 w-full border border-input bg-background px-3 text-sm"
                value={contractorId}
                onChange={(event) => setContractorId(event.target.value)}
              >
                <option value="">All contractors</option>
                {(contractors.data ?? []).map((contractor) => (
                  <option key={contractor.id} value={contractor.id}>
                    {contractor.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {hasFilters ? (
            <div className="self-end">
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {analyticsError ? (
        <Alert variant="destructive">
          <AlertTitle>Dashboard analytics could not be loaded</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            <span>
              {errorMessage(analyticsError, "Unable to load the dashboard.")}
            </span>
            <Button variant="outline" size="sm" onClick={retry}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {loading ? (
        <DashboardSkeleton />
      ) : kpis.data ? (
        <>
          <section aria-labelledby="dashboard-kpis" className="grid gap-3">
            <h2 id="dashboard-kpis" className="text-sm font-medium">
              Key performance indicators
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {kpiCards(kpis.data, persona, canApprove).map((card) => (
                <Card key={card.label} size="sm">
                  <CardHeader>
                    <CardTitle className="text-xs font-normal text-muted-foreground">
                      {card.label}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p
                      className={
                        card.tone === "danger" && card.value > 0
                          ? "text-2xl font-semibold text-destructive"
                          : "text-2xl font-semibold"
                      }
                    >
                      {card.value}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {kpis.data.total} scoped findings: {kpis.data.open} open,{" "}
              {kpis.data.overdue} overdue, and {kpis.data.closed} closed.
            </p>
          </section>

          {kpis.data.total === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="font-medium">No findings match this view</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {hasFilters
                    ? "Clear the filters to return to the full scoped dashboard."
                    : "Charts and queues will populate as findings are recorded."}
                </p>
                {hasFilters ? (
                  <Button
                    className="mt-4"
                    variant="outline"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          <section
            aria-label="Finding distributions"
            className="grid gap-4 lg:grid-cols-2"
          >
            {CHARTS.map((chart) => (
              <BreakdownChart
                key={chart.dimension}
                title={chart.title}
                noun={chart.noun}
                entries={aggregateChartBreakdown(
                  breakdownRows,
                  chart.dimension
                )}
                label={chart.dimension === "status" ? statusLabel : undefined}
              />
            ))}
          </section>
        </>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle as="h2">{action.title}</CardTitle>
          <CardDescription>
            Earliest target dates first, with server-side pagination.
          </CardDescription>
          <CardAction>
            <Button nativeButton={false} render={<Link href={queuePath} />}>
              Open full queue
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <DashboardQueue
            data={queue.data}
            loading={queue.isLoading}
            error={queue.error}
            empty={action.empty}
            basePath={basePath}
            page={queuePage}
            onPageChange={setQueuePage}
          />
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href={`${basePath}/findings`} />}
        >
          Open findings register
        </Button>
        {canCreate ? (
          <Button
            nativeButton={false}
            render={<Link href={`${basePath}/findings/new`} />}
          >
            Raise New Finding
          </Button>
        ) : null}
      </div>
    </div>
  )
}

function kpiCards(
  kpis: AnalyticsKpis,
  persona: "client" | "contractor",
  canApprove: boolean
): KpiCard[] {
  const actionCard: KpiCard =
    persona === "contractor"
      ? {
          label: "Awaiting my action",
          value: kpis.awaitingResponse + kpis.returnedToContractor,
        }
      : canApprove
        ? { label: "Pending approval", value: kpis.pendingApproval }
        : { label: "Pending verification", value: kpis.pendingVerification }
  return [
    { label: "Total findings", value: kpis.total },
    { label: "Open", value: kpis.open },
    { label: "Overdue", value: kpis.overdue, tone: "danger" },
    actionCard,
    { label: "Investigation required", value: kpis.investigationRequired },
    { label: "Closed", value: kpis.closed, tone: "success" },
  ]
}

function BreakdownChart({
  title,
  noun,
  entries,
  label,
}: {
  title: string
  noun: string
  entries: AnalyticsBreakdownEntry[]
  label?: (value: string) => string
}) {
  const total = entries.reduce((sum, entry) => sum + entry.count, 0)
  const maximum = Math.max(0, ...entries.map((entry) => entry.count))
  const visible = entries.slice(0, 6)
  const highest = entries[0]
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{title}</CardTitle>
        <CardDescription aria-live="polite">
          {!highest
            ? "No data is available for this breakdown."
            : `${total} findings across ${entries.length} ${noun}. Highest: ${label ? label(highest.label) : highest.label} (${highest.count}).`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {visible.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No chart data
          </p>
        ) : (
          <>
            <ul className="flex flex-col gap-3" aria-label={title}>
              {visible.map((entry) => (
                <li key={entry.label} className="grid gap-1">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="truncate">
                      {label ? label(entry.label) : entry.label}
                    </span>
                    <span className="font-medium tabular-nums">
                      {entry.count}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-muted" aria-hidden="true">
                    <div
                      className="h-full bg-primary"
                      style={{
                        width: `${maximum ? (entry.count / maximum) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
            {entries.length > visible.length ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Showing the top {visible.length} of {entries.length} {noun}.
              </p>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  )
}

function DashboardQueue({
  data,
  loading,
  error,
  empty,
  basePath,
  page,
  onPageChange,
}: {
  data: ReturnType<typeof useFindingsList>["data"]
  loading: boolean
  error: unknown
  empty: string
  basePath: string
  page: number
  onPageChange: (page: number) => void
}) {
  if (loading)
    return (
      <Skeleton className="h-56 w-full" aria-label="Loading action queue" />
    )
  if (error) {
    return (
      <p role="alert" className="py-6 text-center text-sm text-destructive">
        {errorMessage(error, "Unable to load the action queue.")}
      </p>
    )
  }
  const rows = data?.data ?? []
  const meta = data?.meta
  return (
    <div className="grid gap-3">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Record No.</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Place</TableHead>
              <TableHead>Target</TableHead>
              <TableHead>
                <span className="sr-only">Open finding</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center">
                  {empty}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((finding) => {
                const overdue =
                  finding.status !== "CLOSED" &&
                  new Date(finding.targetDateTime).getTime() < Date.now()
                return (
                  <TableRow key={finding.id}>
                    <TableCell className="font-mono font-medium">
                      {finding.recordNumber}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1">
                        <StatusBadge status={finding.status} />
                        {overdue ? (
                          <Badge variant="destructive">Overdue</Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>{finding.findingType}</TableCell>
                    <TableCell>{finding.place}</TableCell>
                    <TableCell>
                      {formatSiteDate(String(finding.targetDateTime))}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        nativeButton={false}
                        render={
                          <Link href={`${basePath}/findings/${finding.id}`} />
                        }
                      >
                        Open
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
      {meta ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {meta.totalItems} findings in this queue
          </p>
          {meta.totalPages > 1 ? (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
              >
                Previous
              </Button>
              <span className="text-xs">
                Page {page} of {meta.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= meta.totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-4" aria-label="Loading dashboard analytics">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-24" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  )
}
