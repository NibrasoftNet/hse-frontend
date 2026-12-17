import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import AdminMasterValuesPage from "../app/dashboard/admin/master-values/page"

const mocks = vi.hoisted(() => ({
  useAdminMasterValues: vi.fn(),
  useAdminMasterDataMutation: vi.fn(),
}))

vi.mock("@workspace/hse/admin-master-data-service", () => ({
  useAdminMasterValues: mocks.useAdminMasterValues,
  useAdminMasterDataMutation: mocks.useAdminMasterDataMutation,
}))

vi.mock("@workspace/ui/components/authorized-route", () => ({
  AuthorizedRoute: ({ children }: { children: React.ReactNode }) => children,
}))

vi.mock("@workspace/ui/components/admin/admin-ui", () => ({
  AdminPageHeader: ({
    title,
    action,
  }: {
    title: string
    action: React.ReactNode
  }) => (
    <header>
      <h1>{title}</h1>
      {action}
    </header>
  ),
  AdminPagination: () => null,
  AdminTable: ({ rows }: { rows: Array<{ id: string; value: string }> }) => (
    <ul>
      {rows.map((row) => (
        <li key={row.id}>{row.value}</li>
      ))}
    </ul>
  ),
  ConfirmActionButton: () => null,
  ConfirmCancelEditButton: () => null,
}))

describe("admin finding master values", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.useAdminMasterValues.mockImplementation((type: string) => ({
      data: {
        data: [{ id: type, type, value: `${type} value`, active: true }],
        meta: {
          currentPage: 1,
          totalPages: 1,
          totalItems: 1,
          itemsPerPage: 20,
        },
      },
      isLoading: false,
      isError: false,
      error: null,
    }))
    mocks.useAdminMasterDataMutation.mockReturnValue({
      mutate: vi.fn(),
      mutateAsync: vi.fn().mockResolvedValue({}),
      isPending: false,
    })
  })

  it("switches among project phases, finding types, and consequences", async () => {
    const user = userEvent.setup()
    render(<AdminMasterValuesPage />)

    expect(
      screen.getByRole("heading", { name: "Project Phases" })
    ).toBeVisible()
    expect(mocks.useAdminMasterValues).toHaveBeenLastCalledWith(
      "project_phase",
      1
    )

    await user.click(screen.getByRole("tab", { name: "Finding Types" }))
    await waitFor(() => {
      expect(mocks.useAdminMasterValues).toHaveBeenLastCalledWith(
        "finding_type",
        1
      )
    })
    expect(screen.getByRole("heading", { name: "Finding Types" })).toBeVisible()

    await user.click(screen.getByRole("tab", { name: "Consequences" }))
    await waitFor(() => {
      expect(mocks.useAdminMasterValues).toHaveBeenLastCalledWith(
        "consequence",
        1
      )
    })
    expect(screen.getByRole("heading", { name: "Consequences" })).toBeVisible()
  })
})
