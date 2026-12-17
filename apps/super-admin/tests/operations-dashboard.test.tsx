import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { OperationsDashboard } from "@workspace/ui/components/dashboards/operations-dashboard"
import { PERMISSIONS } from "@workspace/hse/permissions"

const mocks = vi.hoisted(() => ({
  role: "INITIATOR",
  analytics: vi.fn(),
  findings: vi.fn(),
  retry: vi.fn(),
}))

vi.mock("@workspace/hse/auth-context", () => ({
  useAuth: () => ({ role: mocks.role, session: { user: { id: "user-1" } } }),
}))

vi.mock("@workspace/hse/auth-client", () => ({
  roleHasPermission: (role: string, permission: unknown) => {
    if (permission === PERMISSIONS.approveFinding) return role === "APPROVER"
    if (permission === PERMISSIONS.createFinding)
      return role === "INITIATOR" || role === "APPROVER"
    return true
  },
}))

vi.mock("@workspace/hse/analytics-service", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, useAnalytics: mocks.analytics }
})

vi.mock("@workspace/hse/use-findings", () => ({
  useFindingsList: mocks.findings,
}))

vi.mock("@workspace/hse/use-master-data", () => ({
  useProjects: () => ({
    data: [{ id: "project-1", name: "Urea Revamp" }],
  }),
  useContractors: () => ({
    data: [{ id: "contractor-1", name: "Doha Constructors" }],
  }),
}))

const kpis = {
  total: 8,
  open: 5,
  overdue: 2,
  closed: 3,
  drafts: 0,
  pendingApproval: 2,
  returnedToInitiator: 0,
  awaitingResponse: 1,
  returnedToContractor: 4,
  pendingVerification: 3,
  extended: 0,
  investigationRequired: 1,
}

const charts = {
  breakdown: [
    {
      status: "AWAITING_RESPONSE",
      findingType: "Unsafe Condition",
      areaName: "QAFCO 1",
      categoryName: "Housekeeping",
      count: "5",
    },
    {
      status: "CLOSED",
      findingType: "Unsafe Act",
      areaName: "QAFCO 2",
      categoryName: "Electrical",
      count: "3",
    },
  ],
}

const queue = {
  data: [
    {
      id: "finding-1",
      recordNumber: "HSE-FR-00001",
      status: "AWAITING_RESPONSE",
      findingType: "Unsafe Condition",
      place: "QAFCO 1 / Pump house",
      targetDateTime: "2026-12-20T06:00:00.000Z",
    },
  ],
  meta: {
    currentPage: 1,
    totalPages: 1,
    totalItems: 1,
    itemsPerPage: 5,
  },
}

function analyticsResult(overrides?: {
  total?: number
  breakdown?: typeof charts.breakdown
  error?: unknown
}) {
  const data = { ...kpis, total: overrides?.total ?? kpis.total }
  return {
    kpis: {
      data: overrides?.error ? undefined : data,
      error: overrides?.error,
      isLoading: false,
      isFetching: false,
      refetch: mocks.retry,
    },
    charts: {
      data: { breakdown: overrides?.breakdown ?? charts.breakdown },
      error: undefined,
      isLoading: false,
      isFetching: false,
      refetch: mocks.retry,
    },
  }
}

describe("OperationsDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.role = "INITIATOR"
    mocks.analytics.mockReturnValue(analyticsResult())
    mocks.findings.mockReturnValue({
      data: queue,
      isLoading: false,
      error: null,
      refetch: mocks.retry,
    })
  })

  it("renders scoped KPIs, accessible chart summaries and the initiator queue", () => {
    render(
      <OperationsDashboard
        persona="client"
        basePath="/dashboard"
        queuePath="/dashboard/queues"
      />
    )

    expect(
      screen.getByText("8 scoped findings: 5 open, 2 overdue, and 3 closed.")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Awaiting My Verification" })
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        "8 findings across 2 statuses. Highest: Awaiting Contractor Response (5)."
      )
    ).toBeInTheDocument()
    expect(screen.getByText("HSE-FR-00001")).toBeInTheDocument()
    expect(mocks.findings).toHaveBeenCalledWith(
      expect.objectContaining({
        status: ["RESPONSE_SUBMITTED", "UNDER_VERIFICATION"],
        observerId: "user-1",
        sortBy: ["targetDateTime:ASC"],
      })
    )
  })

  it("uses the approval queue for an approver", () => {
    mocks.role = "APPROVER"
    render(
      <OperationsDashboard
        persona="client"
        basePath="/dashboard"
        queuePath="/dashboard/queues"
      />
    )

    expect(
      screen.getByRole("heading", { name: "Pending My Approval" })
    ).toBeInTheDocument()
    expect(mocks.findings).toHaveBeenCalledWith(
      expect.objectContaining({ status: ["SUBMITTED"], observerId: undefined })
    )
  })

  it("combines new and returned responses in the contractor action KPI", () => {
    mocks.role = "CONTRACTOR"
    render(
      <OperationsDashboard
        persona="contractor"
        basePath="/contractor-1"
        queuePath="/contractor-1/queues"
      />
    )

    expect(
      screen.getByText("Awaiting my action").parentElement?.parentElement
    ).toHaveTextContent("5")
    expect(screen.queryByLabelText("Contractor")).not.toBeInTheDocument()
    expect(mocks.findings).toHaveBeenCalledWith(
      expect.objectContaining({
        status: ["AWAITING_RESPONSE", "VERIFIED_RETURNED"],
      })
    )
  })

  it("replays project and contractor filters through analytics and the queue", async () => {
    const user = userEvent.setup()
    render(
      <OperationsDashboard
        persona="client"
        basePath="/client-1"
        queuePath="/client-1/queues"
      />
    )

    await user.selectOptions(screen.getByLabelText("Project"), "project-1")
    await user.selectOptions(
      screen.getByLabelText("Contractor"),
      "contractor-1"
    )

    await waitFor(() =>
      expect(mocks.analytics).toHaveBeenLastCalledWith({
        projectId: "project-1",
        contractorId: "contractor-1",
      })
    )
    expect(mocks.findings).toHaveBeenLastCalledWith(
      expect.objectContaining({
        projectId: ["project-1"],
        contractorId: ["contractor-1"],
        page: 1,
      })
    )
  })

  it("shows a no-data state and retries failed analytics", async () => {
    const user = userEvent.setup()
    mocks.analytics.mockReturnValue(
      analyticsResult({ total: 0, breakdown: [] })
    )
    const { unmount } = render(
      <OperationsDashboard
        persona="client"
        basePath="/dashboard"
        queuePath="/dashboard/queues"
      />
    )
    expect(screen.getByText("No findings match this view")).toBeInTheDocument()
    expect(screen.getAllByText("No chart data")).toHaveLength(4)
    unmount()

    mocks.analytics.mockReturnValue(
      analyticsResult({ error: { message: "Analytics unavailable" } })
    )
    render(
      <OperationsDashboard
        persona="client"
        basePath="/dashboard"
        queuePath="/dashboard/queues"
      />
    )
    expect(screen.getByRole("alert")).toHaveTextContent("Analytics unavailable")
    await user.click(screen.getByRole("button", { name: "Try again" }))
    expect(mocks.retry).toHaveBeenCalled()
  })
})
