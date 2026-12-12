"use client"

import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { statusLabel } from "@workspace/hse/finding-status"
import { formatSiteDate, formatSiteDateTime } from "@workspace/ui/lib/site-time"
import { StatusBadge } from "./status-badge"
import type { FindingRecord, OptionItem } from "./types"

export const REGISTER_COLUMN_OPTIONS = [
  { key: "recordNumber", label: "Finding Number" },
  { key: "findingDateTime", label: "Date Raised" },
  { key: "findingType", label: "Finding Type" },
  { key: "category", label: "Category" },
  { key: "place", label: "Place" },
  { key: "contractor", label: "Contractor" },
  { key: "targetDateTime", label: "Target Date" },
  { key: "status", label: "Status" },
  { key: "daysOpen", label: "Days Open" },
  { key: "observer", label: "Initiator" },
  { key: "approver", label: "Approver" },
] as const

export type RegisterColumnKey = (typeof REGISTER_COLUMN_OPTIONS)[number]["key"]

export type RegisterFilters = {
  search: string
  status: string[]
  classification: string[]
  areaId: string[]
  categoryId: string[]
  contractorId: string[]
  projectId: string[]
}

export type RegisterSort = {
  column: string
  direction: "ASC" | "DESC"
}

export type RegisterGrouping =
  "none" | "status" | "category" | "area" | "contractor" | "month"

export type RegisterFilterOptions = {
  areas: OptionItem[]
  categories: OptionItem[]
  contractors: OptionItem[]
  projects: OptionItem[]
}

type FindingsRegisterProps = {
  tableVariant?: "register" | "admin"
  findings: FindingRecord[]
  totalItems: number
  currentPage: number
  totalPages: number
  filters: RegisterFilters
  onFiltersChange: (filters: RegisterFilters) => void
  sort: RegisterSort
  onSortChange: (sort: RegisterSort) => void
  grouping: RegisterGrouping
  onGroupingChange: (grouping: RegisterGrouping) => void
  columns: RegisterColumnKey[]
  onColumnsChange: (columns: RegisterColumnKey[]) => void
  onPageChange: (page: number) => void
  onOpenFinding: (finding: FindingRecord) => void
  filterOptions: RegisterFilterOptions
  loading?: boolean
  error?: string | null
}

const STATUS_OPTIONS = [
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
]

const SORTABLE_COLUMNS = new Set<string>([
  "recordNumber",
  "findingDateTime",
  "targetDateTime",
  "status",
  "daysOpen",
])

function groupKeyFor(
  finding: FindingRecord,
  grouping: RegisterGrouping
): string | null {
  switch (grouping) {
    case "status":
      return statusLabel(finding.status)
    case "category":
      return finding.category?.name ?? "Uncategorised"
    case "area":
      return finding.area?.name ?? "No area"
    case "contractor":
      return finding.contractor?.name ?? "No contractor"
    case "month":
      return formatSiteDate(finding.findingDateTime).slice(-4)
    default:
      return null
  }
}

/**
 * Exports the rows that are currently on screen using the selected columns.
 *
 * The official Excel and PDF exports are produced by the reporting service;
 * this action keeps the register usable in the meantime and follows exactly
 * the filters and columns the user selected.
 */
export function exportRegisterCsv(
  findings: FindingRecord[],
  columns: RegisterColumnKey[]
) {
  const header = REGISTER_COLUMN_OPTIONS.filter((column) =>
    columns.includes(column.key)
  ).map((column) => column.label)

  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`

  const rows = findings.map((finding) =>
    REGISTER_COLUMN_OPTIONS.filter((column) => columns.includes(column.key))
      .map((column) => {
        switch (column.key) {
          case "recordNumber":
            return escape(finding.recordNumber)
          case "findingDateTime":
            return escape(formatSiteDateTime(finding.findingDateTime))
          case "findingType":
            return escape(finding.findingType)
          case "category":
            return escape(finding.category?.name ?? "")
          case "place":
            return escape(finding.place)
          case "contractor":
            return escape(finding.contractor?.name ?? "")
          case "targetDateTime":
            return escape(formatSiteDate(finding.targetDateTime))
          case "status":
            return escape(statusLabel(finding.status))
          case "daysOpen":
            return escape(String(finding.daysOpen ?? 0))
          case "observer":
            return escape(finding.observer?.name ?? "")
          case "approver":
            return escape(finding.approver?.name ?? "")
          default:
            return ""
        }
      })
      .join(",")
  )

  const csv = [header.map(escape).join(","), ...rows].join("\n")
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `findings-register-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

/**
 * The scoped findings register.
 *
 * The filters, sorting, grouping, and column selection are held by the parent
 * so they survive a page change and can be replayed by the export action.
 */
export function FindingsRegister({
  tableVariant = "register",
  findings,
  totalItems,
  currentPage,
  totalPages,
  filters,
  onFiltersChange,
  sort,
  onSortChange,
  grouping,
  onGroupingChange,
  columns,
  onColumnsChange,
  onPageChange,
  onOpenFinding,
  filterOptions,
  loading,
  error,
}: FindingsRegisterProps) {
  const [showFilters, setShowFilters] = React.useState(false)

  const setFilter = <K extends keyof RegisterFilters>(
    key: K,
    value: RegisterFilters[K]
  ) => onFiltersChange({ ...filters, [key]: value })

  const toggleInList = (key: keyof RegisterFilters, value: string) => {
    const current = filters[key] as string[]
    const next = current.includes(value)
      ? current.filter((entry) => entry !== value)
      : [...current, value]
    setFilter(key, next as RegisterFilters[typeof key])
  }

  const grouped = React.useMemo(() => {
    if (grouping === "none") {
      return [
        {
          key: null as string | null,
          label: null as string | null,
          rows: findings,
        },
      ]
    }
    const groups = new Map<string, FindingRecord[]>()
    for (const finding of findings) {
      const key = groupKeyFor(finding, grouping) ?? "Other"
      const rows = groups.get(key) ?? []
      rows.push(finding)
      groups.set(key, rows)
    }
    return Array.from(groups.entries()).map(([key, rows]) => ({
      key,
      label: key,
      rows,
    }))
  }, [findings, grouping])

  const visibleColumns = REGISTER_COLUMN_OPTIONS.filter((column) =>
    columns.includes(column.key)
  )

  const header = (label: string, key: string) => {
    const sortable = SORTABLE_COLUMNS.has(key)
    const active = sortable && sort.column === key
    return (
      <TableHead
        key={key}
        scope="col"
        className={
          tableVariant === "admin" ? undefined : "px-3 py-2 font-medium"
        }
        aria-sort={
          active
            ? sort.direction === "ASC"
              ? "ascending"
              : "descending"
            : sortable
              ? "none"
              : undefined
        }
      >
        {sortable ? (
          <button
            type="button"
            className="inline-flex items-center gap-1 hover:underline"
            onClick={() =>
              onSortChange({
                column: key,
                direction: active && sort.direction === "ASC" ? "DESC" : "ASC",
              })
            }
          >
            {label}
            <span aria-hidden="true" className="text-xs">
              {active ? (sort.direction === "ASC" ? "▲" : "▼") : "↕"}
            </span>
          </button>
        ) : (
          label
        )}
      </TableHead>
    )
  }

  const cell = (finding: FindingRecord, key: RegisterColumnKey) => {
    switch (key) {
      case "recordNumber":
        return <span className="font-mono">{finding.recordNumber}</span>
      case "findingDateTime":
        return formatSiteDateTime(finding.findingDateTime)
      case "findingType":
        return finding.findingType
      case "category":
        return finding.category?.name ?? "—"
      case "place":
        return finding.place
      case "contractor":
        return finding.contractor?.name ?? "—"
      case "targetDateTime":
        return formatSiteDate(finding.targetDateTime)
      case "status":
        return <StatusBadge status={finding.status} />
      case "daysOpen":
        return finding.daysOpen ?? "—"
      case "observer":
        return finding.observer?.name ?? "—"
      case "approver":
        return finding.approver?.name ?? "—"
      default:
        return null
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="Search findings"
          placeholder="Search by record number, place, or description"
          value={filters.search}
          onChange={(event) => setFilter("search", event.target.value)}
          className="max-w-sm"
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={showFilters}
          onClick={() => setShowFilters((current) => !current)}
        >
          {showFilters ? "Hide filters" : "Advanced filters"}
        </Button>

        <div className="flex items-center gap-2">
          <Label
            htmlFor="register-grouping"
            className="text-xs whitespace-nowrap text-muted-foreground"
          >
            Group by
          </Label>
          <Select
            value={grouping}
            onValueChange={(value) =>
              onGroupingChange(value as RegisterGrouping)
            }
          >
            <SelectTrigger
              id="register-grouping"
              size="sm"
              className="w-[10.5rem]"
            >
              <SelectValue placeholder="No grouping" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="none">No grouping</SelectItem>
                <SelectItem value="status">Status</SelectItem>
                <SelectItem value="category">Category</SelectItem>
                <SelectItem value="area">Area</SelectItem>
                <SelectItem value="contractor">Contractor</SelectItem>
                <SelectItem value="month">Month raised</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="outline" size="sm" />}
            >
              Columns
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {/* The label and the items share one group so the menu can label
                  the list of columns. */}
              <DropdownMenuGroup>
                <DropdownMenuLabel>Visible columns</DropdownMenuLabel>
                {REGISTER_COLUMN_OPTIONS.map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.key}
                    checked={columns.includes(column.key)}
                    onCheckedChange={() =>
                      onColumnsChange(
                        columns.includes(column.key)
                          ? columns.filter((key) => key !== column.key)
                          : [...columns, column.key]
                      )
                    }
                  >
                    {column.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => exportRegisterCsv(findings, columns)}
            disabled={findings.length === 0}
          >
            Export
          </Button>
        </div>
      </div>

      {showFilters ? (
        <div className="grid gap-4 border border-border p-4 md:grid-cols-3">
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Status</legend>
            <div className="flex flex-wrap gap-1">
              {STATUS_OPTIONS.map((status) => (
                <Button
                  key={status}
                  type="button"
                  size="sm"
                  variant={
                    filters.status.includes(status) ? "secondary" : "ghost"
                  }
                  aria-pressed={filters.status.includes(status)}
                  onClick={() => toggleInList("status", status)}
                >
                  {statusLabel(status)}
                </Button>
              ))}
            </div>
          </fieldset>

          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Classification</legend>
            <div className="flex flex-wrap gap-1">
              {["EXTERNAL", "INTERNAL"].map((classification) => (
                <Button
                  key={classification}
                  type="button"
                  size="sm"
                  variant={
                    filters.classification.includes(classification)
                      ? "secondary"
                      : "ghost"
                  }
                  aria-pressed={filters.classification.includes(classification)}
                  onClick={() => toggleInList("classification", classification)}
                >
                  {classification === "EXTERNAL" ? "External" : "Internal"}
                </Button>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-2">
            <Label htmlFor="filter-area">Area</Label>
            <Select
              value={filters.areaId[0] ?? ""}
              onValueChange={(value) =>
                setFilter("areaId", value ? [String(value)] : [])
              }
            >
              <SelectTrigger id="filter-area" className="w-full">
                <SelectValue placeholder="All areas" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {filterOptions.areas.map((area) => (
                    <SelectItem key={area.id} value={area.id}>
                      {area.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="filter-category">Main category</Label>
            <Select
              value={filters.categoryId[0] ?? ""}
              onValueChange={(value) =>
                setFilter("categoryId", value ? [String(value)] : [])
              }
            >
              <SelectTrigger id="filter-category" className="w-full">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {filterOptions.categories
                    .filter((category) => !category.parentId)
                    .map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="filter-contractor">Contractor</Label>
            <Select
              value={filters.contractorId[0] ?? ""}
              onValueChange={(value) =>
                setFilter("contractorId", value ? [String(value)] : [])
              }
            >
              <SelectTrigger id="filter-contractor" className="w-full">
                <SelectValue placeholder="All contractors" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {filterOptions.contractors.map((contractor) => (
                    <SelectItem key={contractor.id} value={contractor.id}>
                      {contractor.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="filter-project">Project</Label>
            <Select
              value={filters.projectId[0] ?? ""}
              onValueChange={(value) =>
                setFilter("projectId", value ? [String(value)] : [])
              }
            >
              <SelectTrigger id="filter-project" className="w-full">
                <SelectValue placeholder="All projects" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {filterOptions.projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                onFiltersChange({
                  search: "",
                  status: [],
                  classification: [],
                  areaId: [],
                  categoryId: [],
                  contractorId: [],
                  projectId: [],
                })
              }
            >
              Clear all filters
            </Button>
          </div>
        </div>
      ) : null}

      {loading ? (
        <p className="py-8 text-center text-muted-foreground">
          Loading findings…
        </p>
      ) : error ? (
        <p role="alert" className="py-8 text-center text-destructive">
          {error}
        </p>
      ) : findings.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">
          No findings match the current filters.
        </p>
      ) : (
        <div
          className={
            tableVariant === "admin"
              ? undefined
              : "rounded-lg border border-border"
          }
        >
          <Table
            className={
              tableVariant === "admin"
                ? "min-w-[720px]"
                : "min-w-[720px] text-left text-sm"
            }
          >
            <TableCaption className="sr-only">
              Scoped findings register with status and target dates
            </TableCaption>
            <TableHeader
              className={tableVariant === "admin" ? undefined : "bg-muted/60"}
            >
              <TableRow>
                {visibleColumns.map((column) =>
                  header(column.label, column.key)
                )}
                <TableHead
                  scope="col"
                  className={
                    tableVariant === "admin"
                      ? undefined
                      : "px-3 py-2 font-medium"
                  }
                >
                  <span className="sr-only">Open</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {grouped.map((group) => (
                <React.Fragment key={group.key ?? "all"}>
                  {group.label ? (
                    <TableRow
                      className={
                        tableVariant === "admin" ? undefined : "bg-muted/30"
                      }
                    >
                      <TableCell
                        colSpan={visibleColumns.length + 1}
                        className={
                          tableVariant === "admin"
                            ? "font-medium"
                            : "px-3 py-1 font-medium"
                        }
                      >
                        {group.label} ({group.rows.length})
                      </TableCell>
                    </TableRow>
                  ) : null}
                  {group.rows.map((finding) => (
                    <TableRow
                      key={finding.id}
                      className={
                        tableVariant === "admin"
                          ? undefined
                          : "border-t border-border"
                      }
                    >
                      {visibleColumns.map((column) => (
                        <TableCell
                          key={column.key}
                          className={
                            tableVariant === "admin" ? undefined : "px-3 py-2"
                          }
                        >
                          {cell(finding, column.key)}
                        </TableCell>
                      ))}
                      <TableCell
                        className={
                          tableVariant === "admin"
                            ? undefined
                            : "px-3 py-2 text-right"
                        }
                      >
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenFinding(finding)}
                        >
                          Open
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          {totalItems} finding{totalItems === 1 ? "" : "s"} · Page {currentPage}{" "}
          of {Math.max(totalPages, 1)}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
