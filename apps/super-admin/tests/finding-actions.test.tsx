import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { FindingDto } from "@workspace/api-client"
import { FindingActions } from "@workspace/ui/components/finding/finding-actions"
import { buildFinding } from "./fixtures"

const authMock = vi.hoisted(() => ({ userId: undefined as string | undefined }))

const useFinding = vi.fn()
const approve = vi.fn()
const returnToInitiator = vi.fn()
const reject = vi.fn()
const close = vi.fn()
const returnToContractor = vi.fn()
const requestExtension = vi.fn()
const decideExtension = vi.fn()
const addComment = vi.fn()
const attachEvidence = vi.fn()
const saveAnnotations = vi.fn()
const submit = vi.fn()
const assignSuperApprover = vi.fn()
const withdraw = vi.fn()

vi.mock("@workspace/hse", async () => {
  const { useState } = await import("react")

  /**
   * A mutation that behaves like the one of TanStack Query.
   *
   * The real mutation keeps the message of a failure in its own state and
   * renders the screen again, so the fake one does the same.
   */
  function mutation(run: (variables: unknown) => unknown) {
    const [error, setError] = useState<unknown>(null)

    return {
      isPending: false,
      isError: error !== null,
      error,
      mutateAsync: async (variables: unknown) => {
        try {
          return await run(variables)
        } catch (failure) {
          setError(failure)
          throw failure
        }
      },
    }
  }

  return {
    useFinding: (id: string) => useFinding(id),
    useFindingActions: () => ({
      approve: mutation(approve),
      returnToInitiator: mutation(returnToInitiator),
      reject: mutation(reject),
      close: mutation(close),
      returnToContractor: mutation(returnToContractor),
      requestExtension: mutation(requestExtension),
      decideExtension: mutation(decideExtension),
      addComment: mutation(addComment),
      attachEvidence: mutation(attachEvidence),
      saveAnnotations: mutation(saveAnnotations),
      submit: mutation(submit),
      submitResponse: mutation(vi.fn()),
      assignSuperApprover: mutation(assignSuperApprover),
      withdraw: mutation(withdraw),
    }),
  }
})

vi.mock("@workspace/hse/use-findings", () => {
  const mutation = () => ({ isPending: false, mutateAsync: vi.fn() })
  return {
    useFindingActions: () => ({
      approve: mutation(),
      assignSuperApprover: mutation(),
      attachEvidence: mutation(),
      close: mutation(),
      decideExtension: mutation(),
      reject: mutation(),
      requestExtension: mutation(),
      returnToContractor: mutation(),
      returnToInitiator: mutation(),
      saveAnnotations: mutation(),
      submit: mutation(),
      withdraw: mutation(),
    }),
  }
})

vi.mock("@workspace/hse/users-service", () => ({
  useSuperApproverCandidates: () => ({
    data: [
      {
        id: "user-2",
        name: "Second Super Admin",
        email: "second.super.admin@example.com",
      },
    ],
    isLoading: false,
    error: null,
  }),
}))

vi.mock("@workspace/hse/auth-context", () => ({
  useAuth: () => ({
    session: {
      user: { id: authMock.userId, name: "Frontend Admin" },
      session: { activeOrganizationId: "org-1" },
    },
    role: "APPROVER",
    roleResolved: true,
    organizations: [],
    setActiveOrganization: vi.fn(),
    signOut: vi.fn(),
    isLoading: false,
  }),
  dashboardPath: (role?: string) => `/dashboard/${role ?? "admin"}`,
}))

/** The payload the details screen reads. */
function findingPayload(overrides: Partial<FindingDto> = {}): FindingDto {
  return {
    ...(buildFinding() as unknown as FindingDto),
    ...overrides,
  }
}

async function renderDetails(payload: FindingDto) {
  useFinding.mockReturnValue({ data: payload, isLoading: false, error: null })

  const { default: FindingDetailsPage } =
    await import("../app/dashboard/findings/[id]/page")

  return render(<FindingDetailsPage />)
}

describe("Finding details actions", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authMock.userId = undefined
  })

  it("offers verification actions to the Issuer of a submitted response", () => {
    authMock.userId = "user-1"

    render(
      <FindingActions
        finding={buildFinding({ status: "RESPONSE_SUBMITTED" })}
      />,
    )

    expect(
      screen.getByRole("button", { name: "Return response to contractor" }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Verify and close" }),
    ).toBeInTheDocument()
  })

  it("offers the approval actions only while the finding waits for a decision", async () => {
    await renderDetails(findingPayload({ status: "SUBMITTED" }))

    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Return to initiator" })
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Reject" })).toBeInTheDocument()
  })

  it("offers the withdrawal action next to the approval actions", async () => {
    await renderDetails(findingPayload({ status: "SUBMITTED" }))

    expect(screen.getByRole("button", { name: "Withdraw" })).toBeInTheDocument()
  })

  it("withdraws the finding with the stated reason", async () => {
    const user = userEvent.setup()

    await renderDetails(findingPayload({ status: "SUBMITTED" }))

    await user.click(screen.getByRole("button", { name: "Withdraw" }))
    await user.type(
      screen.getByLabelText(/reason for withdrawing/i),
      "The finding was raised against the wrong plant."
    )
    await user.click(screen.getByRole("button", { name: "Withdraw finding" }))

    await waitFor(() => {
      expect(withdraw).toHaveBeenCalledWith({
        reason: "The finding was raised against the wrong plant.",
      })
    })
  })

  it("does not offer the withdrawal on a terminal record", async () => {
    await renderDetails(findingPayload({ status: "WITHDRAWN" }))

    expect(
      screen.queryByRole("button", { name: "Withdraw" })
    ).not.toBeInTheDocument()
  })

  it("disables the completed request once another approver acted first", async () => {
    await renderDetails(findingPayload({ status: "AWAITING_RESPONSE" }))

    // The first approver action wins: the request is no longer offered.
    expect(
      screen.queryByRole("button", { name: "Approve" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Return to initiator" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Reject" })
    ).not.toBeInTheDocument()
  })

  it("reports the conflict when a stale decision reaches the API", async () => {
    const user = userEvent.setup()
    approve.mockRejectedValue(
      new Error(
        "Only SUBMITTED findings can be approved (first approver action wins)."
      )
    )

    await renderDetails(findingPayload({ status: "SUBMITTED" }))

    await user.click(screen.getByRole("button", { name: "Approve" }))
    await user.type(
      screen.getByPlaceholderText(/type the full name/i),
      "A. Approver"
    )
    await user.click(
      screen.getByRole("button", { name: /confirm approve finding/i })
    )

    expect(
      await screen.findAllByText(
        "Only SUBMITTED findings can be approved (first approver action wins)."
      )
    ).not.toHaveLength(0)
  })

  it("offers the closure only while a response waits for verification", async () => {
    await renderDetails(findingPayload({ status: "RESPONSE_SUBMITTED" }))

    expect(
      screen.getByRole("button", { name: "Verify and close" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Return response to contractor" })
    ).toBeInTheDocument()
  })

  it("blocks every action on a terminal record", async () => {
    await renderDetails(findingPayload({ status: "CLOSED" }))

    expect(
      screen.getByText(
        "This finding is in a terminal state; no further lifecycle actions are available."
      )
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Approve" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Verify and close" })
    ).not.toBeInTheDocument()
  })

  it("records the closed date and the final status of the record", async () => {
    await renderDetails(
      findingPayload({
        status: "CLOSED",
        closedAt: "2026-12-05T06:00:00.000Z",
      })
    )

    await userEvent
      .setup()
      .click(screen.getByRole("tab", { name: "Closing Information" }))

    await waitFor(() => {
      expect(screen.getByText("05 Dec 2026, 09:00")).toBeInTheDocument()
    })
    expect(screen.getAllByText("Closed").length).toBeGreaterThan(0)
  })

  it("offers the handover of the verification authority to an approver", async () => {
    await renderDetails(findingPayload({ status: "RESPONSE_SUBMITTED" }))

    expect(
      screen.getByRole("button", { name: "Assign super approver" })
    ).toBeInTheDocument()
  })

  it("hands the verification authority to the chosen Approver", async () => {
    const user = userEvent.setup()

    await renderDetails(findingPayload({ status: "RESPONSE_SUBMITTED" }))

    await user.click(
      screen.getByRole("button", { name: "Assign super approver" })
    )

    expect(
      screen.getByText("Assign the super approver — HSE-FR-00001")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("combobox"))
    await user.click(
      await screen.findByRole("option", { name: "Second Super Admin" })
    )

    // The toolbar and the dialog both carry the label, so the last button
    // belongs to the dialog.
    const confirm = screen.getAllByRole("button", {
      name: "Assign super approver",
    })
    await user.click(confirm[confirm.length - 1]!)

    await waitFor(() => {
      expect(assignSuperApprover).toHaveBeenCalledWith(
        expect.objectContaining({ superApproverId: "user-2" })
      )
    })
  })

  it("names the assigned Super Approver on the record", async () => {
    await renderDetails(
      findingPayload({
        status: "RESPONSE_SUBMITTED",
        superApproverId: "user-2",
        superApprover: {
          id: "user-2",
          name: "Second Super Admin",
          email: "superadmin@qafco.com",
        },
      })
    )

    await userEvent
      .setup()
      .click(screen.getByRole("tab", { name: "General Information" }))

    expect(screen.getByText("Assigned super approver")).toBeInTheDocument()
    expect(screen.getByText("Second Super Admin")).toBeInTheDocument()
  })
})
