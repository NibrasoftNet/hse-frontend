import { expect, test } from "@playwright/test"
import {
  signInAsApprover,
  signInAsContractor,
  signInAsInitiator,
} from "./helpers"

test.describe("Operational dashboard journeys", () => {
  test("shows an Initiator their scoped metrics and verification queue", async ({
    page,
  }) => {
    await signInAsInitiator(page)
    await page.goto("/dashboard/client")

    await expect(
      page.getByRole("heading", { name: "Operational overview" })
    ).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Key performance indicators" })
    ).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Awaiting My Verification" })
    ).toBeVisible()
    await expect(page.getByLabel("Project")).toBeVisible()
    await expect(page.getByLabel("Contractor")).toBeVisible()
  })

  test("shows an Approver the approval action queue", async ({ page }) => {
    await signInAsApprover(page)
    await page.goto("/dashboard/client")

    await expect(
      page.getByRole("heading", { name: "Pending My Approval" })
    ).toBeVisible()
    await expect(
      page.getByText("Pending approval", { exact: true })
    ).toBeVisible()
  })

  test("shows a Contractor their action queue without client filters", async ({
    page,
  }) => {
    await signInAsContractor(page)
    await page.goto("/dashboard/contractor")

    await expect(
      page.getByRole("heading", { name: "Awaiting My Action" })
    ).toBeVisible()
    await expect(
      page.getByText("Awaiting my action", { exact: true })
    ).toBeVisible()
    await expect(page.getByLabel("Project")).toBeVisible()
    await expect(page.getByLabel("Contractor")).toHaveCount(0)
  })
})
