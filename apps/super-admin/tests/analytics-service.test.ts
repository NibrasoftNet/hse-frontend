import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  aggregateChartBreakdown,
  analyticsChartsOptions,
  analyticsKpisOptions,
  type AnalyticsChartRow,
} from "@workspace/hse/analytics-service"

const fetchMock = vi.fn()

describe("analytics service", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal("fetch", fetchMock)
  })

  it("loads scoped KPIs with encoded filters and unwraps the API envelope", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          status: true,
          path: "/api/v1/analytics/kpis",
          statusCode: 200,
          result: { total: 3, open: 2, closed: 1 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    )

    const result = await analyticsKpisOptions({
      projectId: "project 1",
      contractorId: "contractor-1",
    }).queryFn()

    expect(result.total).toBe(3)
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5020/api/v1/analytics/kpis?projectId=project+1&contractorId=contractor-1",
      expect.objectContaining({ credentials: "include", cache: "no-store" })
    )
  })

  it("loads the chart breakdown and preserves API error messages", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ breakdown: [] }), { status: 200 })
    )
    await expect(analyticsChartsOptions({}).queryFn()).resolves.toEqual({
      breakdown: [],
    })

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Organization is deactivated" }), {
        status: 403,
      })
    )
    await expect(analyticsChartsOptions({}).queryFn()).rejects.toMatchObject({
      message: "Organization is deactivated",
      status: 403,
    })
  })

  it("aggregates one independent chart series from the grouped API rows", () => {
    const rows: AnalyticsChartRow[] = [
      {
        status: "OPEN",
        findingType: "Unsafe Act",
        areaName: "QAFCO 1",
        categoryName: "Housekeeping",
        count: "2",
      },
      {
        status: "CLOSED",
        findingType: "Unsafe Condition",
        areaName: "QAFCO 1",
        categoryName: "Housekeeping",
        count: "3",
      },
      {
        status: "OPEN",
        findingType: "Unsafe Act",
        areaName: null,
        categoryName: null,
        count: "1",
      },
    ]

    expect(aggregateChartBreakdown(rows, "area")).toEqual([
      { label: "QAFCO 1", count: 5 },
      { label: "Not specified", count: 1 },
    ])
    expect(aggregateChartBreakdown(rows, "status")).toEqual([
      { label: "CLOSED", count: 3 },
      { label: "OPEN", count: 3 },
    ])
  })
})
