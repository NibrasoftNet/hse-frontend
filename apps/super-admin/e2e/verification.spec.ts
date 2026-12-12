import { expect, test } from "@playwright/test"
import {
  ADMIN_APP_PATHS,
  apiGet,
  apiPost,
  apiPostExpectingFailure,
  createExternalFinding,
  findUserId,
  listNotifications,
  openFinding,
  openQueue,
  readMasterData,
  signInAsAdmin,
  signInAsApprover,
  signInAsContractor,
  signInAsInitiator,
  signInAsVerifier,
  submitContractorResponse,
  E2E_VERIFIER_EMAIL,
} from "./helpers"

/** The closure data a Super Approver has to supply. */
const closurePayload = {
  preventiveCompletionTime: "2026-12-10T06:00:00.000Z",
  comment: "The barrier was inspected and signed off.",
  verifierSignature: "V. Verifier",
}

/**
 * Raises a finding, dispatches it to the contractor, and waits for the
 * submitted response that the Super Approver has to accept.
 *
 * Every step belongs to the account that owns it: the Initiator raises the
 * finding, the Approver dispatches it, and the Contractor answers it.
 */
async function findingWithSubmittedResponse(
  page: Parameters<typeof createExternalFinding>[0]
) {
  await signInAsInitiator(page)
  const masterData = await readMasterData(page)
  const finding = await createExternalFinding(page, masterData)

  await signInAsApprover(page)
  await apiPost(page, `/api/v1/findings/${finding.id}/approve`, {
    approverSignature: "A. Approver",
  })

  await signInAsContractor(page)
  const status = await submitContractorResponse(page, finding.id)
  expect(status).toBe(201)

  return finding
}

test.describe("Verification and closure journey", () => {
  test("refuses a Super Approver without the explicit verification authority", async ({
    page,
  }) => {
    const finding = await findingWithSubmittedResponse(page)

    // A Super-Approver that was not assigned the closure cannot close the
    // record of another Initiator.
    await signInAsVerifier(page)
    const refused = await apiPostExpectingFailure(
      page,
      `/api/v1/findings/${finding.id}/close`,
      closurePayload
    )
    expect(refused).toBe(403)

    // The record keeps its state.
    const detail = await apiGet(page, `/api/v1/findings/${finding.id}`)
    const result = detail.result as { status: string; closedAt: string | null }
    expect(result.status).toBe("RESPONSE_SUBMITTED")
    expect(result.closedAt).toBeNull()
  })

  test("closes the finding once the verification authority was handed over", async ({
    page,
  }) => {
    const finding = await findingWithSubmittedResponse(page)

    // The Super-Approver is a member of the client organization, so the
    // administration API of the Super Admin resolves its identifier.
    await signInAsAdmin(page)
    const superApproverId = await findUserId(page, E2E_VERIFIER_EMAIL)

    // The Approver hands the verification over to the second Super-Approver.
    await signInAsApprover(page)
    await apiPost(
      page,
      `/api/v1/findings/${finding.id}/assign-super-approver`,
      {
        superApproverId,
        comment: "The second Super-Approver takes the closure.",
      }
    )

    // The handover is part of the audit history of the record.
    const assigned = await apiGet(page, `/api/v1/findings/${finding.id}`)
    const assignedResult = assigned.result as {
      superApproverId: string | null
      workflowEvents: Array<{ action: string; comment?: string | null }>
    }
    expect(assignedResult.superApproverId).toBe(superApproverId)
    expect(
      assignedResult.workflowEvents.some(
        (event) => event.action === "ASSIGN_SUPER_APPROVER"
      )
    ).toBe(true)

    // The assigned Super Approver closes the record.
    await signInAsVerifier(page)
    await apiPost(page, `/api/v1/findings/${finding.id}/close`, closurePayload)

    const closed = await apiGet(page, `/api/v1/findings/${finding.id}`)
    const closedResult = closed.result as {
      status: string
      closedAt: string | null
    }
    expect(closedResult.status).toBe("CLOSED")
    expect(closedResult.closedAt).not.toBeNull()

    // The details screen shows the closed timestamp and the final status. It
    // belongs to the operational workspace, so the Initiator opens it.
    await signInAsInitiator(page)
    await openFinding(page, finding.id)
    await page.getByRole("tab", { name: "Closing Information" }).click()
    const panel = page.getByRole("tabpanel")
    await expect(panel.getByText("Closed at")).toBeVisible()
    await expect(panel.getByText("Final status")).toBeVisible()
    await expect(panel.getByText("Closed", { exact: true })).toBeVisible()
  })

  test("shows the closure in the verification queue and notifies the parties", async ({
    page,
  }) => {
    const finding = await findingWithSubmittedResponse(page)

    // The response waits for verification in the queue of the Initiator, who
    // holds the verification permission.
    await signInAsInitiator(page)
    await openQueue(page, ADMIN_APP_PATHS.verificationQueue)
    await expect(page.getByText(finding.recordNumber)).toBeVisible()

    await apiPost(page, `/api/v1/findings/${finding.id}/close`, closurePayload)

    // The contractor is told that the finding is closed.
    await signInAsContractor(page)
    const notifications = await listNotifications(page)
    expect(
      notifications.some(
        (notification) =>
          notification.type === "FINDING_CLOSED" &&
          notification.findingId === finding.id
      )
    ).toBe(true)
  })
})
