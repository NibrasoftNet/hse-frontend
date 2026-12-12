import { expect, test } from '@playwright/test';
import { E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD } from './helpers';

const email = E2E_ADMIN_EMAIL;
const password = E2E_ADMIN_PASSWORD;

async function signIn(page: import('@playwright/test').Page) {
  await page.goto('/sign-in');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/admin$/);
}

test('signs in, lands on the admin dashboard, and signs out', async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('heading', { name: 'Super Admin' })).toBeVisible();

  // The sign-out lives in the menu of the signed-in member.
  await page.getByRole('button', { name: new RegExp(email) }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
});

test('sends a Super Admin back to the admin dashboard from another role route', async ({
  page,
}) => {
  await signIn(page);

  await page.goto('/dashboard/client');
  await expect(page).toHaveURL(/\/dashboard\/admin$/);

  await page.goto('/dashboard/contractor');
  await expect(page).toHaveURL(/\/dashboard\/admin$/);
});

test('keeps the operational screens away from the Super Admin', async ({
  page,
}) => {
  await signIn(page);

  // The Super Admin manages the platform, not the findings.
  await expect(
    page.getByRole('link', { name: 'Users', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Finding categories', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Findings register', exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: 'Work queues', exact: true }),
  ).toHaveCount(0);

  await page.goto('/dashboard/findings');
  await expect(page).toHaveURL(/\/dashboard\/admin$/);
});

test('shows an invalid invitation error', async ({ page }) => {
  await page.goto('/accept-invitation?token=not-a-real-invitation');
  await expect(
    page.getByRole('alert').filter({ hasText: /not found|unavailable/i }),
  ).toBeVisible();
});
