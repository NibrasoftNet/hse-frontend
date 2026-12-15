"use client"

import { requestHeaders } from "../mutation"
import { unwrap } from "../api-errors"

export type FindingsReportColumnKey =
  | "recordNumber"
  | "findingDateTime"
  | "findingType"
  | "category"
  | "place"
  | "contractor"
  | "targetDateTime"
  | "status"
  | "daysOpen"
  | "observer"
  | "approver"

export type FindingsReportQuery = {
  search?: string
  status?: string[]
  classification?: string[]
  projectId?: string[]
  areaId?: string[]
  categoryId?: string[]
  contractorId?: string[]
  observerId?: string
  findingDateFrom?: string
  findingDateTo?: string
  columns?: FindingsReportColumnKey[]
}

export type FindingsReportRow = {
  id: string
  recordNumber: string
  findingDateTime: string | null
  findingType: string
  category: string
  place: string
  contractor: string
  targetDateTime: string | null
  status: string
  daysOpen: number
  observer: string
  approver: string
  classification: string
  assignmentMode: string
  project: string
  description: string
  createdAt: string | null
  closedAt: string | null
  area: string
  investigationRequired: boolean
}

export type FindingsReportDataset = {
  kind: "findings-register"
  generatedAt: string
  timeZone: string
  columns: Array<{ key: FindingsReportColumnKey; label: string }>
  filters: FindingsReportQuery
  total: number
  rows: FindingsReportRow[]
  previewTruncated?: boolean
}

export type FindingsReportFormat = "xlsx" | "pdf"

function apiBase(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5020"
}

async function responseError(response: Response): Promise<never> {
  let message = `The report request failed (${response.status}).`
  try {
    const body = (await response.json()) as {
      message?: string | { errors?: Record<string, string> }
      errors?: Record<string, string>
    }
    const messageObject =
      typeof body.message === "object" ? body.message : undefined
    const errors = body.errors ?? messageObject?.errors
    const first = errors ? Object.values(errors)[0] : undefined
    if (first) message = first
    else if (typeof body.message === "string") message = body.message
  } catch {
    // Keep the HTTP status message when the server did not return JSON.
  }
  throw { message, status: response.status }
}

export async function previewFindingsReport(
  query: FindingsReportQuery
): Promise<FindingsReportDataset> {
  const response = await fetch(`${apiBase()}/api/v1/reports/findings/preview`, {
    method: "POST",
    credentials: "include",
    cache: "no-store",
    headers: { ...requestHeaders, "Content-Type": "application/json" },
    body: JSON.stringify(query),
  })
  if (!response.ok) return responseError(response)
  return unwrap((await response.json()) as FindingsReportDataset)
}

export function reportFilename(
  disposition: string | null,
  fallback: string
): string {
  if (!disposition) return fallback
  const match = /filename="([^"]+)"|filename=([^;]+)/i.exec(disposition)
  return (match?.[1] ?? match?.[2] ?? fallback).trim()
}

export function saveReportBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

async function downloadReport(
  path: string,
  init: RequestInit,
  fallbackFilename: string
): Promise<string> {
  const response = await fetch(`${apiBase()}${path}`, {
    ...init,
    credentials: "include",
    cache: "no-store",
    headers: { ...requestHeaders, ...init.headers },
  })
  if (!response.ok) return responseError(response)
  const blob = await response.blob()
  const filename = reportFilename(
    response.headers.get("Content-Disposition"),
    fallbackFilename
  )
  saveReportBlob(blob, filename)
  return filename
}

export async function downloadFindingsReport(
  query: FindingsReportQuery,
  format: FindingsReportFormat
): Promise<string> {
  return downloadReport(
    "/api/v1/reports/findings/export",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...query, format }),
    },
    `findings-register.${format}`
  )
}

export async function downloadOfficialFindingRecord(
  findingId: string,
  recordNumber: string
): Promise<string> {
  return downloadReport(
    `/api/v1/reports/findings/${encodeURIComponent(findingId)}/official-record.pdf`,
    { method: "GET" },
    `${recordNumber}-official-record.pdf`
  )
}

export type ReportInsightKind =
  "management-summary" | "executive-dashboard" | "monthly-hse"

export type FindingsInsightsQuery = FindingsReportQuery & {
  month?: string
}

export type ReportQueueEntry = {
  id: string
  recordNumber: string
  status: string
  targetDateTime: string | null
  daysOpen: number
  owner: string
}

export type FindingsInsightsDataset = {
  kind: ReportInsightKind
  generatedAt: string
  timeZone: string
  period: { from: string | null; to: string | null; label: string }
  filters: FindingsInsightsQuery
  kpis: {
    newFindings: number
    closed: number
    open: number
    overdue: number
    pendingApproval: number
    awaitingResponse: number
    pendingVerification: number
    extended: number
    investigationRequired: number
    closureRate: number
    averageDaysToClose: number
  }
  breakdowns: Record<
    "status" | "category" | "area" | "contractor",
    Array<{ label: string; count: number }>
  >
  trend: Array<{ period: string; newFindings: number; closed: number }>
  queues: Record<
    "pendingApproval" | "awaitingResponse" | "pendingVerification" | "overdue",
    ReportQueueEntry[]
  >
  register: FindingsReportDataset
}

export async function previewInsightsReport(
  kind: ReportInsightKind,
  query: FindingsInsightsQuery
): Promise<FindingsInsightsDataset> {
  const response = await fetch(
    `${apiBase()}/api/v1/reports/insights/${kind}/preview`,
    {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: { ...requestHeaders, "Content-Type": "application/json" },
      body: JSON.stringify(query),
    }
  )
  if (!response.ok) return responseError(response)
  return unwrap((await response.json()) as FindingsInsightsDataset)
}

export async function downloadInsightsReport(
  kind: ReportInsightKind,
  query: FindingsInsightsQuery,
  format: FindingsReportFormat
): Promise<string> {
  return downloadReport(
    `/api/v1/reports/insights/${kind}/export`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...query, format }),
    },
    `${kind}.${format}`
  )
}
