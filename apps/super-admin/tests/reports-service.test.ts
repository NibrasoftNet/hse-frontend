import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  downloadFindingsReport,
  previewFindingsReport,
  reportFilename,
} from "@workspace/hse/reports-service"

const fetchMock = vi.fn()

describe("reports service", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal("fetch", fetchMock)
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL: vi.fn(() => "blob:report"),
      revokeObjectURL: vi.fn(),
    })
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
  })

  it("unwraps the backend preview envelope and posts the filters", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          status: true,
          path: "/api/v1/reports/findings/preview",
          statusCode: 200,
          result: { kind: "findings-register", total: 0, rows: [] },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    )

    const result = await previewFindingsReport({ search: "pump" })

    expect(result.total).toBe(0)
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5020/api/v1/reports/findings/preview",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ search: "pump" }),
      })
    )
  })

  it("downloads the XLSX blob with the server-provided audit-safe filename", async () => {
    fetchMock.mockResolvedValue(
      new Response("xlsx", {
        status: 200,
        headers: {
          "Content-Disposition":
            'attachment; filename="findings-register-2026-12-15.xlsx"',
        },
      })
    )

    const filename = await downloadFindingsReport({}, "xlsx")

    expect(filename).toBe("findings-register-2026-12-15.xlsx")
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5020/api/v1/reports/findings/export",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ format: "xlsx" }),
      })
    )
  })

  it("parses quoted and unquoted content-disposition filenames", () => {
    expect(
      reportFilename('attachment; filename="report.pdf"', "fallback.pdf")
    ).toBe("report.pdf")
    expect(
      reportFilename("attachment; filename=report.xlsx", "fallback.xlsx")
    ).toBe("report.xlsx")
    expect(reportFilename(null, "fallback.pdf")).toBe("fallback.pdf")
  })
})
