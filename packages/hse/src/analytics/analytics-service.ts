"use client"

import { useQuery } from "@tanstack/react-query"
import { requestHeaders } from "../mutation"
import { unwrap } from "../api-errors"

export type AnalyticsQuery = {
  projectId?: string
  contractorId?: string
}

export type AnalyticsKpis = {
  total: number
  open: number
  overdue: number
  closed: number
  drafts: number
  pendingApproval: number
  returnedToInitiator: number
  awaitingResponse: number
  returnedToContractor: number
  pendingVerification: number
  extended: number
  investigationRequired: number
}

export type AnalyticsChartRow = {
  status: string
  findingType: string
  areaName?: string | null
  categoryName?: string | null
  count: string
}

export type AnalyticsBreakdownEntry = { label: string; count: number }
export type AnalyticsDimension = "status" | "findingType" | "area" | "category"

const DIMENSION_FIELDS: Record<AnalyticsDimension, keyof AnalyticsChartRow> = {
  status: "status",
  findingType: "findingType",
  area: "areaName",
  category: "categoryName",
}

function apiBase(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5020"
}

function queryString(query: AnalyticsQuery): string {
  const params = new URLSearchParams()
  if (query.projectId) params.set("projectId", query.projectId)
  if (query.contractorId) params.set("contractorId", query.contractorId)
  const value = params.toString()
  return value ? `?${value}` : ""
}

async function getAnalytics<T>(
  path: "kpis" | "charts",
  query: AnalyticsQuery
): Promise<T> {
  const response = await fetch(
    `${apiBase()}/api/v1/analytics/${path}${queryString(query)}`,
    {
      credentials: "include",
      cache: "no-store",
      headers: requestHeaders,
    }
  )
  if (!response.ok) {
    let message = `Unable to load dashboard analytics (${response.status}).`
    try {
      const body = (await response.json()) as { message?: string }
      if (body.message) message = body.message
    } catch {
      // Keep the HTTP status message when the response is not JSON.
    }
    throw { message, status: response.status }
  }
  const body = (await response.json()) as T | { breakdown: AnalyticsChartRow[] }
  return unwrap(body as T)
}

export function analyticsKpisOptions(query: AnalyticsQuery) {
  return {
    queryKey: ["analytics", "kpis", query] as const,
    queryFn: () => getAnalytics<AnalyticsKpis>("kpis", query),
    staleTime: 30_000,
  }
}

export function analyticsChartsOptions(query: AnalyticsQuery) {
  return {
    queryKey: ["analytics", "charts", query] as const,
    queryFn: () =>
      getAnalytics<{ breakdown: AnalyticsChartRow[] }>("charts", query),
    staleTime: 30_000,
  }
}

export function useAnalytics(query: AnalyticsQuery) {
  const kpis = useQuery(analyticsKpisOptions(query))
  const charts = useQuery(analyticsChartsOptions(query))
  return { kpis, charts }
}

/**
 * The chart endpoint groups by every dimension together. Summing one selected
 * dimension produces the independent series rendered by each dashboard chart.
 */
export function aggregateChartBreakdown(
  rows: AnalyticsChartRow[],
  dimension: AnalyticsDimension
): AnalyticsBreakdownEntry[] {
  const field = DIMENSION_FIELDS[dimension]
  const counts = new Map<string, number>()
  for (const row of rows) {
    const rawLabel = row[field]
    const label =
      typeof rawLabel === "string" && rawLabel.trim()
        ? rawLabel
        : "Not specified"
    const count = Number(row.count)
    counts.set(
      label,
      (counts.get(label) ?? 0) + (Number.isFinite(count) ? count : 0)
    )
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}
