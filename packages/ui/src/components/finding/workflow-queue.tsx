"use client"

import * as React from "react"
import { cn } from "cn"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@workspace/ui/components/pagination"
import { formatSiteDate, formatSiteDateTime } from "@workspace/ui/lib/site-time"
import { StatusBadge } from "./status-badge"
import type { FindingRecord } from "./types"

export type WorkflowQueueTab = {
  key: string
  label: string
  /** The statuses the tab collects. */
  statuses: string[]
  /**
   * The rule that collects the records of the tab.
   *
   * A queue that collects its items by another rule than the status, such as
   * the extension queue, supplies the rule itself.
   */
  matches?: (finding: FindingRecord) => boolean
  /**
   * The number of items in the tab.
   *
   * A queue that collects its items by a rule other than the status, such as
   * the extension queue, supplies the count itself.
   */
  count?: number
}

type WorkflowQueueProps = {
  tabs: WorkflowQueueTab[]
  activeTab: string
  onTabChange: (key: string) => void
  findings: FindingRecord[]
  loading?: boolean
  error?: string | null
  onOpen: (finding: FindingRecord) => void
  /** Renders the permitted actions for a finding in this queue. */
  renderActions?: (finding: FindingRecord) => React.ReactNode
  emptyMessage?: string
  /** Shows a badge with the days the finding is past its target date. */
  overdue?: boolean
  pagination?: {
    currentPage: number
    totalPages: number
    totalItems: number
    itemsPerPage: number
    onPageChange: (page: number) => void
  }
}

/**
 * Collects the records of a tab.
 *
 * A tab may collect its records by status, by its own rule, or take the
 * records the queue hands over as they are.
 */
function collect(
  tab: WorkflowQueueTab | undefined,
  findings: FindingRecord[],
): FindingRecord[] {
  if (!tab) return findings
  if (tab.matches) return findings.filter(tab.matches)
  if (tab.statuses.length === 0) return findings
  return findings.filter((finding) => tab.statuses.includes(finding.status))
}

/**
 * The shared queue surface for the external workflow.
 *
 * The approver, contractor, extension, and verification queues differ only in
 * their tabs and the actions they allow, so they share one list component.
 */
export function WorkflowQueue({
  tabs,
  activeTab,
  onTabChange,
  findings,
  loading,
  error,
  onOpen,
  renderActions,
  emptyMessage = "This queue is empty.",
  overdue = false,
  pagination,
}: WorkflowQueueProps) {
  const counts = React.useMemo(() => {
    const map = new Map<string, number | undefined>()
    for (const tab of tabs) {
      if (tab.count !== undefined) {
        map.set(tab.key, tab.count)
      } else if (pagination) {
        map.set(
          tab.key,
          tab.key === activeTab && !tab.matches
            ? pagination.totalItems
            : undefined,
        )
      } else {
        map.set(tab.key, collect(tab, findings).length)
      }
    }
    return map
  }, [tabs, findings, pagination, activeTab])

  // The tab decides which records are on screen. A tab without statuses takes
  // the records the queue hands over as they are, because it collects them by
  // another rule such as a pending extension request.
  const visible = React.useMemo(
    () => collect(tabs.find((tab) => tab.key === activeTab), findings),
    [tabs, activeTab, findings],
  )

  return (
    <div className="flex flex-col gap-4">
      <div
        role="tablist"
        aria-label="Workflow queues"
        className="border-border flex flex-wrap gap-1 border-b"
      >
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            onClick={() => onTabChange(tab.key)}
            className={cn(
              "px-3 py-2 text-sm font-medium",
              activeTab === tab.key
                ? "border-primary text-foreground border-b-2"
                : "text-muted-foreground hover:text-foreground border-b-2 border-transparent",
            )}
          >
            {tab.label}
            {counts.get(tab.key) !== undefined && counts.get(tab.key)! > 0 ? (
              <span className="bg-muted ml-2 rounded px-1.5 py-0.5 text-xs">
                {counts.get(tab.key)}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-muted-foreground py-8 text-center">Loading the queue…</p>
      ) : error ? (
        <p role="alert" className="text-destructive py-8 text-center">
          {error}
        </p>
      ) : visible.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center">{emptyMessage}</p>
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Queue entries">
          {visible.map((finding) => {
            const isOverdue =
              overdue &&
              finding.status !== 'CLOSED' &&
              new Date(finding.targetDateTime).getTime() < Date.now()

            return (
              <li
                key={finding.id}
                className="border-border flex flex-col gap-3 border p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-medium">
                      {finding.recordNumber}
                    </span>
                    <StatusBadge status={finding.status} />
                    {isOverdue ? (
                      <Badge variant="destructive">Overdue</Badge>
                    ) : null}
                  </div>
                  <p className="text-sm">{finding.description}</p>
                  <p className="text-muted-foreground text-xs">
                    {finding.findingType} · {finding.place} · Target{' '}
                    {formatSiteDate(finding.targetDateTime)} · Days open{' '}
                    {finding.daysOpen ?? '—'}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {renderActions?.(finding)}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onOpen(finding)}
                  >
                    Open
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {pagination && pagination.totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground text-sm" aria-live="polite">
            Showing {(pagination.currentPage - 1) * pagination.itemsPerPage + 1}
            –{Math.min(
              pagination.currentPage * pagination.itemsPerPage,
              pagination.totalItems,
            )}{' '}
            of {pagination.totalItems} findings
          </p>
          <Pagination className="mx-0 w-auto justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#previous-page"
                  aria-disabled={pagination.currentPage <= 1}
                  className={cn(
                    pagination.currentPage <= 1 && "pointer-events-none opacity-50",
                  )}
                  onClick={(event) => {
                    event.preventDefault()
                    if (pagination.currentPage > 1) {
                      pagination.onPageChange(pagination.currentPage - 1)
                    }
                  }}
                />
              </PaginationItem>
              {pagination.currentPage > 2 ? (
                <PaginationItem>
                  <PaginationLink
                    href="#page-1"
                    onClick={(event) => {
                      event.preventDefault()
                      pagination.onPageChange(1)
                    }}
                  >
                    1
                  </PaginationLink>
                </PaginationItem>
              ) : null}
              {pagination.currentPage > 3 ? (
                <PaginationItem>
                  <PaginationEllipsis />
                </PaginationItem>
              ) : null}
              {pagination.currentPage > 1 ? (
                <PaginationItem>
                  <PaginationLink
                    href={`#page-${pagination.currentPage - 1}`}
                    onClick={(event) => {
                      event.preventDefault()
                      pagination.onPageChange(pagination.currentPage - 1)
                    }}
                  >
                    {pagination.currentPage - 1}
                  </PaginationLink>
                </PaginationItem>
              ) : null}
              <PaginationItem>
                <PaginationLink href={`#page-${pagination.currentPage}`} isActive aria-current="page">
                  {pagination.currentPage}
                </PaginationLink>
              </PaginationItem>
              {pagination.currentPage < pagination.totalPages ? (
                <PaginationItem>
                  <PaginationLink
                    href={`#page-${pagination.currentPage + 1}`}
                    onClick={(event) => {
                      event.preventDefault()
                      pagination.onPageChange(pagination.currentPage + 1)
                    }}
                  >
                    {pagination.currentPage + 1}
                  </PaginationLink>
                </PaginationItem>
              ) : null}
              {pagination.currentPage < pagination.totalPages - 2 ? (
                <PaginationItem>
                  <PaginationEllipsis />
                </PaginationItem>
              ) : null}
              {pagination.currentPage < pagination.totalPages - 1 ? (
                <PaginationItem>
                  <PaginationLink
                    href={`#page-${pagination.totalPages}`}
                    onClick={(event) => {
                      event.preventDefault()
                      pagination.onPageChange(pagination.totalPages)
                    }}
                  >
                    {pagination.totalPages}
                  </PaginationLink>
                </PaginationItem>
              ) : null}
              <PaginationItem>
                <PaginationNext
                  href="#next-page"
                  aria-disabled={pagination.currentPage >= pagination.totalPages}
                  className={cn(
                    pagination.currentPage >= pagination.totalPages && "pointer-events-none opacity-50",
                  )}
                  onClick={(event) => {
                    event.preventDefault()
                    if (pagination.currentPage < pagination.totalPages) {
                      pagination.onPageChange(pagination.currentPage + 1)
                    }
                  }}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      ) : null}
    </div>
  )
}
