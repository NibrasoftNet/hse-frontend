import { expect, test } from "@playwright/test"
import {
  createExternalFinding,
  openFinding,
  readMasterData,
  signInAsInitiator,
} from "./helpers"

test.describe("Reports journeys", () => {
  test("previews and downloads the register and the Monthly HSE report", async ({
    page,
  }) => {
    await signInAsInitiator(page)
    await page.goto("/dashboard/reports")

    await page.getByRole("button", { name: "Preview report" }).click()
    await expect(page.getByText(/matching records/)).toBeVisible()

    const [workbook] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download Excel" }).click(),
    ])
    expect(workbook.suggestedFilename()).toMatch(/\.xlsx$/)

    const [registerPdf] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download PDF" }).click(),
    ])
    expect(registerPdf.suggestedFilename()).toMatch(/\.pdf$/)

    await page.getByRole("tab", { name: "Monthly HSE" }).click()
    await page.getByLabel("Reporting month").fill("2026-12")
    await page.getByRole("button", { name: "Preview report" }).click()
    await expect(page.getByText("December 2026")).toBeVisible()

    const [monthlyPdf] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download PDF" }).click(),
    ])
    expect(monthlyPdf.suggestedFilename()).toMatch(/monthly-hse-.*\.pdf$/)
  })

  test("downloads the official record from finding details", async ({
    page,
  }) => {
    await signInAsInitiator(page)
    const masterData = await readMasterData(page)
    const finding = await createExternalFinding(page, masterData)

    await openFinding(page, finding.id)
    const [officialRecord] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Official PDF" }).click(),
    ])

    expect(officialRecord.suggestedFilename()).toContain("official-record")
    expect(officialRecord.suggestedFilename()).toMatch(/\.pdf$/)
  })
})
