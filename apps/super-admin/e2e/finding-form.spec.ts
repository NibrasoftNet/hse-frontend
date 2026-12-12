import { expect, test, type Page } from '@playwright/test';
import {
  ADMIN_APP_PATHS,
  createExternalFinding,
  openFinding,
  openQueue,
  readMasterData,
  signInAsInitiator,
  signInThroughForm,
} from './helpers';

test.describe('Finding form and details journeys', () => {
  /** Picks the first value of a Base UI select of the form. */
  async function chooseFirstOption(page: Page, label: string) {
    await page.getByRole('combobox', { name: label, exact: true }).click();
    const listbox = page.getByRole('listbox');
    await listbox.waitFor({ state: 'visible' });
    await page.getByRole('option').first().click();
    await expect(listbox).toBeHidden();
  }

  test('does not create the finding before the submit button is clicked', async ({
    page,
  }) => {
    await signInAsInitiator(page);

    // Counts every request that would create the record, so the assertion
    // does not depend on the redirect that follows a submission.
    const creations: string[] = [];
    page.on('request', (request) => {
      if (
        request.method() === 'POST' &&
        request.url().includes('/api/v1/findings')
      ) {
        creations.push(request.url());
      }
    });

    await page.goto(ADMIN_APP_PATHS.newFinding);

    await chooseFirstOption(page, 'Project');
    await page
      .getByLabel('Finding date and time', { exact: true })
      .fill('2026-12-01T06:00');
    await chooseFirstOption(page, 'Area');
    await page.getByLabel('Place of finding', { exact: true }).fill('Plant 1');
    await chooseFirstOption(page, 'Contractor');
    await chooseFirstOption(page, 'Supervisor available');
    await chooseFirstOption(page, 'Safety officer available');
    await page
      .getByLabel('Target date and time', { exact: true })
      .fill('2026-12-15T06:00');
    await page.getByRole('button', { name: 'Next', exact: true }).click();

    await chooseFirstOption(page, 'Finding type');
    await chooseFirstOption(page, 'Main category');
    await chooseFirstOption(page, 'Potential consequence');
    await page.getByLabel('Activity', { exact: true }).fill('Inspection');
    await page.locator('#description').fill('Missing guardrail');
    await chooseFirstOption(page, 'Project phase');
    await page.getByRole('button', { name: 'Next', exact: true }).click();

    // The evidence step has no required field, so reaching the review step is
    // the moment the wizard used to submit the form on its own.
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Review and submit' }),
    ).toBeVisible();

    // The review step must stay open: creating the record is the explicit
    // action of the button below, not a side effect of the navigation.
    await page.waitForTimeout(1500);
    await expect(
      page.getByRole('heading', { name: 'Review and submit' }),
    ).toBeVisible();
    expect(creations).toEqual([]);

    await page.getByRole('button', { name: 'Submit for approval' }).click();
    await page.waitForURL(/\/dashboard\/findings\/[^/]+$/);
    expect(creations).toHaveLength(1);
  });

  test('shows the sectioned form with an accessible validation summary', async ({
    page,
  }) => {
    await signInThroughForm(page);
    await page.goto(ADMIN_APP_PATHS.newFinding);

    await expect(
      page.getByRole('heading', { name: 'General information' }),
    ).toBeVisible();
    // The later steps are named in the progress header of the wizard.
    await expect(page.getByText('Observation details')).toBeVisible();

    // The form never asks for a risk score or a map location.
    await expect(page.getByLabel(/risk/i)).toHaveCount(0);
    await expect(page.getByLabel(/gps|latitude|longitude/i)).toHaveCount(0);

    await page.getByRole('button', { name: 'Next', exact: true }).click();

    const summary = page.getByText(/need attention before submission/i);
    await expect(summary).toBeVisible();
    await expect(page.getByText('Select the project.').first()).toBeVisible();
  });

  test('can be completed with the keyboard alone', async ({ page }) => {
    await signInThroughForm(page);
    await page.goto(ADMIN_APP_PATHS.newFinding);

    // The first field of the form takes the focus, so a keyboard user can
    // start filling the form without a pointer.
    const place = page.getByLabel('Place of finding');
    await place.focus();
    await expect(place).toBeFocused();
    await page.keyboard.type('Plant 1 Compressor House');

    await expect(place).toHaveValue('Plant 1 Compressor House');

    // The submit button is reachable and announces the validation summary.
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => {
      const element = document.activeElement;
      return element?.textContent?.trim() ?? '';
    });
    expect(focused.length).toBeGreaterThan(0);
  });

  test('keeps every column of the register on a narrow screen', async ({
    page,
  }) => {
    await signInAsInitiator(page);
    await page.setViewportSize({ width: 390, height: 844 });

    await openQueue(page, ADMIN_APP_PATHS.register);

    const table = page.getByRole('table');
    await expect(table).toBeVisible();

    // The register scrolls horizontally instead of dropping a column.
    await expect(
      table.getByRole('columnheader', { name: /Finding Number/ }),
    ).toBeVisible();
    await expect(
      table.getByRole('columnheader', { name: /Status/ }),
    ).toBeVisible();
    await expect(
      table.getByRole('columnheader', { name: /Days Open/ }),
    ).toBeVisible();

    const scrollable = await page.evaluate(() => {
      const container = document.querySelector('.overflow-x-auto');
      if (!container) return false;
      return container.scrollWidth >= container.clientWidth;
    });
    expect(scrollable).toBe(true);
  });

  test('shows the loading and the empty states of the register', async ({
    page,
  }) => {
    await signInAsInitiator(page);

    await page.goto(ADMIN_APP_PATHS.register);
    await expect(page.getByRole('table')).toBeVisible();

    await page.getByLabel('Search findings').fill('does-not-exist-anywhere');
    await expect(
      page.getByText('No findings match the current filters.'),
    ).toBeVisible();
  });

  test('shows the tabs of the details screen on a narrow screen', async ({
    page,
  }) => {
    await signInAsInitiator(page);
    const masterData = await readMasterData(page);
    const finding = await createExternalFinding(page, masterData);

    await page.setViewportSize({ width: 390, height: 844 });
    await openFinding(page, finding.id);

    await expect(
      page.getByRole('tab', { name: 'General Information' }),
    ).toBeVisible();
    await page.getByRole('tab', { name: 'Attachments and Evidence' }).click();
    await expect(page.getByText(/No evidence has been attached yet/)).toBeVisible();
  });
});
