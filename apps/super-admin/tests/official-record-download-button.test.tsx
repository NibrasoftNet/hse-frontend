import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { OfficialRecordDownloadButton } from "@workspace/ui/components/reports/official-record-download-button"

const mocks = vi.hoisted(() => ({
  download: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}))

vi.mock("@workspace/hse/reports-service", () => ({
  downloadOfficialFindingRecord: mocks.download,
}))

vi.mock("@workspace/ui/components/toast", () => ({
  toast: { success: mocks.success, error: mocks.error },
}))

describe("OfficialRecordDownloadButton", () => {
  beforeEach(() => vi.clearAllMocks())

  it("downloads the official record for the finding", async () => {
    mocks.download.mockResolvedValue("HSE-FR-00001-official-record.pdf")
    const user = userEvent.setup()
    render(
      <OfficialRecordDownloadButton
        findingId="finding-1"
        recordNumber="HSE-FR-00001"
      />
    )

    await user.click(screen.getByRole("button", { name: "Official PDF" }))

    await waitFor(() =>
      expect(mocks.download).toHaveBeenCalledWith("finding-1", "HSE-FR-00001")
    )
    expect(mocks.success).toHaveBeenCalled()
  })

  it("shows the server error without retrying automatically", async () => {
    mocks.download.mockRejectedValue({ message: "Finding not found" })
    const user = userEvent.setup()
    render(
      <OfficialRecordDownloadButton
        findingId="missing"
        recordNumber="HSE-FR-99999"
      />
    )

    await user.click(screen.getByRole("button", { name: "Official PDF" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Finding not found"
    )
    expect(mocks.download).toHaveBeenCalledTimes(1)
  })
})
