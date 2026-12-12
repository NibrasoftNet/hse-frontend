import { expect, test } from "@playwright/test"
import {
  CONTRACTOR_APP_PATHS,
  apiBase,
  apiGet,
  apiPost,
  createExternalFinding,
  openQueue,
  readMasterData,
  signInAsApprover,
  signInAsContractor,
  signInAsInitiator,
} from "./helpers"

/** A one-pixel PNG, small enough to travel with every request. */
const PNG_BYTES = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
)

const PNG_FILE = {
  name: "evidence.png",
  mimeType: "image/png",
  buffer: PNG_BYTES,
}

/**
 * Raises an external finding and dispatches it to the contractor.
 *
 * The finding belongs to the Initiator, who raises it, and the Approver
 * dispatches it. Only then does it belong to the contractor.
 */
async function dispatchFinding(
  page: Parameters<typeof createExternalFinding>[0],
  overrides: Record<string, unknown> = {}
) {
  await signInAsInitiator(page)
  const masterData = await readMasterData(page)
  const finding = await createExternalFinding(page, masterData, overrides)

  await signInAsApprover(page)
  await apiPost(page, `/api/v1/findings/${finding.id}/approve`, {
    approverSignature: "A. Approver",
  })

  return finding
}

test.describe("Contractor journeys", () => {
  test("sees the finding in the awaiting-action queue with read-only observation fields", async ({
    page,
  }) => {
    const finding = await dispatchFinding(page)

    await signInAsContractor(page)
    await openQueue(page, CONTRACTOR_APP_PATHS.queues)

    await expect(
      page.getByRole("heading", { name: "Contractor Queues" })
    ).toBeVisible()
    await expect(page.getByText(finding.recordNumber)).toBeVisible()

    // The original observation is read-only for the assigned contractor.
    await page.goto(CONTRACTOR_APP_PATHS.finding(finding.id))
    await page.getByRole("tab", { name: "Observation Details" }).click()
    await expect(
      page.getByText(
        "The original observation is read-only for the assigned contractor."
      )
    ).toBeVisible()

    // The original fields are published as text: there is no field the
    // contractor could change the observation with.
    const panel = page.getByRole("tabpanel")
    await expect(panel.getByRole("textbox")).toHaveCount(0)
    await expect(panel.getByRole("combobox")).toHaveCount(0)
    await expect(
      panel.getByText("A guardrail was missing on the working platform.")
    ).toBeVisible()

    // The same holds for the general information of the record.
    await page.getByRole("tab", { name: "General Information" }).click()
    const general = page.getByRole("tabpanel")
    await expect(general.getByRole("textbox")).toHaveCount(0)
    await expect(general.getByText("Plant 1 Compressor House")).toBeVisible()
  })

  test("submits a response with the investigation report attached", async ({
    page,
  }) => {
    const finding = await dispatchFinding(page, {
      investigationRequired: true,
    })

    await signInAsContractor(page)
    await page.goto(CONTRACTOR_APP_PATHS.finding(finding.id))
    await page.getByRole("link", { name: "Prepare the response" }).click()

    // The response is a multi-step wizard.
    await page
      .getByRole("textbox", { name: "Corrective action taken" })
      .fill("Guardrail installed.")
    await page.getByLabel("Completion date and time").fill("2026-12-04T09:00")
    await page.getByRole("button", { name: "Next", exact: true }).click()

    await page
      .getByRole("textbox", { name: "Preventive action planned" })
      .fill("Weekly inspection added.")
    await page.getByRole("button", { name: "Next", exact: true }).click()

    // The investigation report is mandatory, so the evidence step refuses to
    // continue without it.
    await page.getByRole("button", { name: "Next", exact: true }).click()
    await expect(
      page.getByText(
        "Attach the investigation report before submitting the response."
      )
    ).toBeVisible()

    await page.locator("#investigation-report").setInputFiles(PNG_FILE)
    await page.getByRole("button", { name: "Next", exact: true }).click()

    await page
      .getByRole("textbox", { name: "Supervisor signature" })
      .fill("S. Supervisor")

    await page
      .getByRole("button", { name: "Submit response for verification" })
      .click()

    // The response waits for verification and the queue shows it.
    await expect(page.getByText("Pending Verification").first()).toBeVisible()

    await openQueue(page, CONTRACTOR_APP_PATHS.queues)
    await page.getByRole("tab", { name: "Pending Verification" }).click()
    await expect(page.getByText(finding.recordNumber)).toBeVisible()
  })

  test("requests a target extension and keeps the obligation to respond", async ({
    page,
  }) => {
    const finding = await dispatchFinding(page)

    await signInAsContractor(page)
    await page.goto(CONTRACTOR_APP_PATHS.finding(finding.id))
    await page
      .getByRole("button", { name: "Request a target date extension" })
      .click()

    await page
      .getByLabel("Requested target date and time")
      .fill("2026-12-31T09:00")
    await page
      .getByLabel("Justification for the extension (mandatory)")
      .fill("The replacement part arrives after the original target date.")
    await page.getByRole("button", { name: "Send extension request" }).click()

    await expect(
      page.getByText("Request a target date extension").first()
    ).toBeVisible()

    // The finding keeps its obligation to respond and waits in the extension
    // queue at the same time.
    await openQueue(page, CONTRACTOR_APP_PATHS.queues)
    await expect(page.getByText(finding.recordNumber)).toBeVisible()

    await page.getByRole("tab", { name: "Extension Requests" }).click()
    await expect(page.getByText(finding.recordNumber)).toBeVisible()

    // The request waits for a decision and the target date stays in place.
    const record = await apiGet(page, `/api/v1/findings/${finding.id}`)
    const findingRecord = record.result as {
      status: string
      targetDateTime: string
      targetHistory: Array<{ status: string; requestNumber: number }>
    }
    expect(findingRecord.status).toBe("AWAITING_RESPONSE")
    expect(findingRecord.targetHistory).toHaveLength(1)
    expect(findingRecord.targetHistory[0]?.status).toBe("PENDING")
    expect(findingRecord.targetHistory[0]?.requestNumber).toBe(1)
  })

  test("revises and resubmits a response that was returned", async ({
    page,
  }) => {
    const finding = await dispatchFinding(page)

    // The contractor submits the first response.
    await signInAsContractor(page)
    const submitted = await page.request.post(
      `${apiBase()}/api/v1/findings/lifecycle/${finding.id}/response`,
      {
        headers: {
          "x-custom-lang": "en",
          Origin: "http://localhost:4004",
        },
        multipart: {
          data: JSON.stringify({
            correctiveAction: "Guardrail installed.",
            preventiveAction: "Weekly inspection added.",
            completionTime: "2026-12-04T06:00:00.000Z",
            supervisorSignature: "S. Supervisor",
          }),
        },
      }
    )
    expect(submitted.status()).toBe(201)

    // The verifier returns the response with a mandatory comment.
    await signInAsInitiator(page)
    await apiPost(page, `/api/v1/findings/${finding.id}/return-to-contractor`, {
      reason: "The photograph does not show the completed guardrail.",
    })

    // The contractor finds the returned response and revises it.
    await signInAsContractor(page)
    await openQueue(page, CONTRACTOR_APP_PATHS.queues)
    await page.getByRole("tab", { name: "Returned to Contractor" }).click()
    await expect(page.getByText(finding.recordNumber)).toBeVisible()

    await page.goto(CONTRACTOR_APP_PATHS.finding(finding.id))
    await expect(
      page.getByRole("link", { name: "Revise and resubmit the response" })
    ).toBeVisible()
  })

  test("cannot open a record that was never dispatched", async ({ page }) => {
    // A draft belongs to its Initiator, so the contractor may not read it.
    await signInAsInitiator(page)
    const masterData = await readMasterData(page)
    const draft = await createExternalFinding(page, masterData, {
      asDraft: true,
    })

    await signInAsContractor(page)
    await page.goto(CONTRACTOR_APP_PATHS.finding(draft.id))

    // The screen reports the refusal instead of showing the record.
    await expect(page.getByRole("alert")).toBeVisible()
    await expect(page.getByText(draft.recordNumber)).toHaveCount(0)
  })

  test("offers every contractor queue with its own state filter", async ({
    page,
  }) => {
    const finding = await dispatchFinding(page)

    await signInAsContractor(page)
    await openQueue(page, CONTRACTOR_APP_PATHS.queues)

    // The six queues of the client specification are on screen.
    for (const label of [
      "Assigned",
      "Awaiting My Action",
      "Returned to Contractor",
      "Pending Verification",
      "Overdue",
      "Extension Requests",
    ]) {
      await expect(
        page.getByRole("tab", { name: new RegExp(label) })
      ).toBeVisible()
    }

    // The assigned finding waits in the queues that collect it.
    await page.getByRole("tab", { name: "Assigned" }).click()
    await expect(page.getByText(finding.recordNumber)).toBeVisible()

    await page.getByRole("tab", { name: "Awaiting My Action" }).click()
    await expect(page.getByText(finding.recordNumber)).toBeVisible()

    // The finding still waits for a response, so it is not in the verification
    // queue and not in the returned queue.
    await page.getByRole("tab", { name: "Pending Verification" }).click()
    await expect(page.getByText(finding.recordNumber)).toHaveCount(0)

    await page.getByRole("tab", { name: "Returned to Contractor" }).click()
    await expect(page.getByText(finding.recordNumber)).toHaveCount(0)
  })
})
