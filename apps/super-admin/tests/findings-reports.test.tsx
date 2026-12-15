import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { FindingsReports } from "@workspace/ui/components/reports/findings-reports"

const mocks = vi.hoisted(() => ({
  preview: vi.fn(),
  previewInsights: vi.fn(),
  downloadRegister: vi.fn(),
  downloadInsights: vi.fn(),
  downloadOfficial: vi.fn(),
  success: vi.fn(),
}))

vi.mock("@workspace/hse/reports-service", () => ({
  previewFindingsReport: mocks.preview,
  previewInsightsReport: mocks.previewInsights,
  downloadFindingsReport: mocks.downloadRegister,
  downloadInsightsReport: mocks.downloadInsights,
  downloadOfficialFindingRecord: mocks.downloadOfficial,
}))

vi.mock("@workspace/hse/use-master-data", () => ({
  useFindingFormOptions: () => ({
    options: {
      projects: [],
      areas: [],
      categories: [],
      findingTypes: [],
      consequences: [],
      projectPhases: [],
      contractors: [],
    },
    isLoading: false,
    error: null,
  }),
}))

vi.mock("@workspace/ui/components/toast", () => ({
  toast: { success: mocks.success, error: vi.fn() },
}))

const dataset = {
  kind: "findings-register",
  generatedAt: "2026-12-15T00:00:00.000Z",
  timeZone: "Asia/Qatar",
  columns: [
    { key: "recordNumber", label: "Record No." },
    { key: "status", label: "Status" },
  ],
  filters: {},
  total: 1,
  rows: [
    {
      id: "finding-1",
      recordNumber: "HSE-FR-00001",
      findingDateTime: "2026-12-01T06:00:00.000Z",
      findingType: "Unsafe Condition",
      category: "Housekeeping",
      place: "QAFCO 1",
      contractor: "Doha Constructors",
      targetDateTime: "2026-12-20T06:00:00.000Z",
      status: "CLOSED",
      daysOpen: 9,
      observer: "Issa Initiator",
      approver: "Adam Approver",
      classification: "EXTERNAL",
      assignmentMode: "DIRECT_CONTRACTOR",
      project: "Urea Revamp",
      description: "Oil observed below pump P-101.",
    },
  ],
  previewTruncated: false,
} as const

const insightsDataset = {
  kind: "monthly-hse",
  generatedAt: "2026-12-15T00:00:00.000Z",
  timeZone: "Asia/Qatar",
  period: { from: null, to: null, label: "December 2026" },
  filters: {},
  kpis: {
    newFindings: 1,
    closed: 1,
    open: 0,
    overdue: 0,
    pendingApproval: 0,
    awaitingResponse: 0,
    pendingVerification: 0,
    extended: 0,
    investigationRequired: 0,
    closureRate: 100,
    averageDaysToClose: 9,
  },
  breakdowns: { status: [], category: [], area: [], contractor: [] },
  trend: [{ period: "2026-12", newFindings: 1, closed: 1 }],
  queues: {
    pendingApproval: [],
    awaitingResponse: [],
    pendingVerification: [],
    overdue: [],
  },
  register: dataset,
} as const

describe("FindingsReports", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.preview.mockResolvedValue(dataset)
    mocks.previewInsights.mockResolvedValue(insightsDataset)
    mocks.downloadInsights.mockResolvedValue("monthly-hse-2026-12-15.pdf")
    mocks.downloadRegister.mockResolvedValue(
      "findings-register-2026-12-15.xlsx"
    )
    mocks.downloadOfficial.mockResolvedValue("HSE-FR-00001-official-record.pdf")
  })

  it("previews the selected filters and downloads the register in the requested format", async () => {
    const user = userEvent.setup()
    render(<FindingsReports />)

    await user.type(screen.getByLabelText("Search"), "pump")
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Status" }),
      "CLOSED"
    )
    await user.click(screen.getByRole("button", { name: "Preview report" }))

    expect(await screen.findByText("HSE-FR-00001")).toBeInTheDocument()
    expect(mocks.preview).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "pump",
        status: ["CLOSED"],
        classification: undefined,
      })
    )

    await user.click(screen.getByRole("button", { name: "Download Excel" }))
    await waitFor(() =>
      expect(mocks.downloadRegister).toHaveBeenCalledWith(
        expect.objectContaining({
          search: "pump",
          status: ["CLOSED"],
          classification: undefined,
        }),
        "xlsx"
      )
    )
  })

  it("downloads the official record for the selected preview row", async () => {
    const user = userEvent.setup()
    render(<FindingsReports />)

    await user.click(screen.getByRole("button", { name: "Preview report" }))
    await user.click(
      await screen.findByRole("button", { name: "Official PDF" })
    )

    await waitFor(() =>
      expect(mocks.downloadOfficial).toHaveBeenCalledWith(
        "finding-1",
        "HSE-FR-00001"
      )
    )
    expect(mocks.success).toHaveBeenCalledWith(
      "Official record downloaded",
      "HSE-FR-00001-official-record.pdf"
    )
  })

  it("surfaces a failed preview without enabling downloads", async () => {
    mocks.preview.mockRejectedValue({ message: "No organization selected" })
    const user = userEvent.setup()
    render(<FindingsReports />)

    await user.click(screen.getByRole("button", { name: "Preview report" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No organization selected"
    )
    expect(
      screen.getByRole("button", { name: "Download Excel" })
    ).toBeDisabled()
  })

  it("previews and downloads the Monthly HSE report for the selected month", async () => {
    const user = userEvent.setup()
    render(<FindingsReports />)

    await user.click(screen.getByRole("tab", { name: "Monthly HSE" }))
    fireEvent.change(screen.getByLabelText("Reporting month"), {
      target: { value: "2026-12" },
    })
    await user.click(screen.getByRole("button", { name: "Preview report" }))

    expect(await screen.findByText("December 2026")).toBeInTheDocument()
    expect(mocks.previewInsights).toHaveBeenCalledWith(
      "monthly-hse",
      expect.objectContaining({ month: "2026-12" })
    )

    await user.click(screen.getByRole("button", { name: "Download PDF" }))
    await waitFor(() =>
      expect(mocks.downloadInsights).toHaveBeenCalledWith(
        "monthly-hse",
        expect.objectContaining({ month: "2026-12" }),
        "pdf"
      )
    )
  })
})
