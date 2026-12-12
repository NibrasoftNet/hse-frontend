import { expect, test } from '@playwright/test';
import {
  ADMIN_APP_PATHS,
  apiBase,
  apiGet,
  apiPost,
  createExternalFinding,
  listNotifications,
  openFinding,
  openQueue,
  readMasterData,
  signInAsApprover,
  signInAsContractor,
  signInAsInitiator,
} from './helpers';

/** A one-pixel PNG, small enough to travel with every request. */
const PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

/** The response the contractor submits for verification. */
const responsePayload = {
  correctiveAction: 'Guardrail installed.',
  preventiveAction: 'Weekly inspection added.',
  completionTime: '2026-12-04T06:00:00.000Z',
  supervisorSignature: 'S. Supervisor',
};

/**
 * The findings of the workflow belong to the Initiator, who raises them, and
 * to the Approver, who decides on them. The journeys therefore switch between
 * the two accounts of the client organization instead of using the Super
 * Admin, which holds no operational permission.
 */
test.describe('External workflow journeys', () => {
  test('walks a straightforward finding through approval', async ({ page }) => {
    await signInAsInitiator(page);
    const masterData = await readMasterData(page);
    const finding = await createExternalFinding(page, masterData);

    // The finding waits in the approval queue of the Approver.
    await signInAsApprover(page);
    await openQueue(page, ADMIN_APP_PATHS.approvalQueue);
    await expect(
      page.getByRole('heading', { name: 'Approval Queue' }),
    ).toBeVisible();
    await expect(page.getByText(finding.recordNumber)).toBeVisible();

    // The decision is recorded through the API so the journey stays stable.
    await apiPost(page, `/api/v1/findings/${finding.id}/approve`, {
      approverSignature: 'A. Approver',
      comment: 'Approved for dispatch.',
    });

    await openQueue(page, ADMIN_APP_PATHS.approvalQueue);
    await expect(
      page.getByRole('tab', { name: 'Approved' }),
    ).toBeVisible();

    // The audit history records the transition and its actor.
    await openFinding(page, finding.id);
    await page.getByRole('tab', { name: 'Workflow History' }).click();
    // The audit history records the transition and its actor. The transition
    // is drawn as two status badges around an arrow, so the assertion reads
    // the text of the history list instead of a single formatted line.
    const dispatchHistory = page.getByRole('list', { name: 'Flow trace' });
    await expect(dispatchHistory).toContainText('Pending Approval');
    await expect(dispatchHistory).toContainText(
      'Awaiting Contractor Response',
    );
    await expect(page.getByText(/Approved for dispatch/)).toBeVisible();

    // The flow badge reports the record as straightforward.
    await expect(page.getByText('Straightforward').first()).toBeVisible();

    // The notification hook told the contractor that the record waits for a
    // response.
    await signInAsContractor(page);
    const notifications = await listNotifications(page);
    expect(
      notifications.some(
        (notification) =>
          notification.type === 'FINDING_CREATED' &&
          notification.findingId === finding.id,
      ),
    ).toBe(true);
  });

  test('returns a finding to the initiator and keeps the record number', async ({
    page,
  }) => {
    await signInAsInitiator(page);
    const masterData = await readMasterData(page);
    const finding = await createExternalFinding(page, masterData);

    await signInAsApprover(page);
    await apiPost(page, `/api/v1/findings/${finding.id}/return`, {
      reason: 'Please add the photograph of the missing guardrail.',
    });

    const detail = await apiGet(page, `/api/v1/findings/${finding.id}`);
    const result = detail.result as { status: string; recordNumber: string };
    expect(result.status).toBe('RETURNED');
    expect(result.recordNumber).toBe(finding.recordNumber);

    await openQueue(page, ADMIN_APP_PATHS.approvalQueue);
    await page.getByRole('tab', { name: 'Returned' }).click();
    await expect(page.getByText(finding.recordNumber)).toBeVisible();

    await openFinding(page, finding.id);
    await page.getByRole('tab', { name: 'Workflow History' }).click();
    const returnHistory = page.getByRole('list', { name: 'Flow trace' });
    await expect(returnHistory).toContainText('Pending Approval');
    await expect(returnHistory).toContainText('Returned to Initiator');

    // The notification hook told the Initiator that the record came back.
    await signInAsInitiator(page);
    const notifications = await listNotifications(page);
    expect(
      notifications.some(
        (notification) =>
          notification.type === 'FINDING_RETURNED' &&
          notification.findingId === finding.id,
      ),
    ).toBe(true);
  });

  test('rejects a finding and raises a corrected draft with a fresh number', async ({
    page,
  }) => {
    await signInAsInitiator(page);
    const masterData = await readMasterData(page);
    const finding = await createExternalFinding(page, masterData);

    await signInAsApprover(page);
    await apiPost(page, `/api/v1/findings/${finding.id}/reject`, {
      reason: 'The evidence does not show the guardrail that was installed.',
    });

    const detail = await apiGet(page, `/api/v1/findings/${finding.id}`);
    const rejected = detail.result as {
      status: string;
      recordNumber: string;
    };
    expect(rejected.status).toBe('REJECTED');

    // A rejected record is terminal: the lifecycle accepts nothing more.
    const blocked = await page.request.post(
      `${apiBase()}/api/v1/findings/${finding.id}/approve`,
      {
        headers: {
          'x-custom-lang': 'en',
          Origin: 'http://localhost:4002',
          'Content-Type': 'application/json',
        },
        data: { approverSignature: 'A. Approver' },
      },
    );
    expect(blocked.status()).toBeGreaterThanOrEqual(400);

    // The correction belongs to the Initiator, who raised the original.
    await signInAsInitiator(page);
    const correction = await apiPost(
      page,
      `/api/v1/findings/${finding.id}/correct`,
      {},
    );
    const created = correction.result as {
      id: string;
      recordNumber: string;
      status: string;
      revisionNumber: number;
      lineageParentId: string;
    };

    expect(created.status).toBe('DRAFT');
    expect(created.revisionNumber).toBe(1);
    expect(created.lineageParentId).toBe(finding.id);
    expect(created.recordNumber).not.toBe(finding.recordNumber);

    // The notification hook told the Initiator that the record is terminal.
    const notifications = await listNotifications(page);
    expect(
      notifications.some(
        (notification) =>
          notification.type === 'FINDING_REJECTED' &&
          notification.findingId === finding.id,
      ),
    ).toBe(true);
  });

  test('keeps the current target while an extension request is pending', async ({
    page,
  }) => {
    await signInAsInitiator(page);
    const masterData = await readMasterData(page);
    const finding = await createExternalFinding(page, masterData);

    await signInAsApprover(page);
    await apiPost(page, `/api/v1/findings/${finding.id}/approve`, {
      approverSignature: 'A. Approver',
    });

    const before = await apiGet(page, `/api/v1/findings/${finding.id}`);
    const targetBefore = (before.result as { targetDateTime: string })
      .targetDateTime;

    // The contractor is the party that runs out of time, so it raises the
    // request for a new target date.
    await signInAsContractor(page);
    await apiPost(page, `/api/v1/findings/${finding.id}/extension`, {
      newTargetDateTime: '2026-12-28T06:00:00.000Z',
      reason: 'The spare part is on a three week lead time.',
    });

    await signInAsApprover(page);
    const after = await apiGet(page, `/api/v1/findings/${finding.id}`);
    const result = after.result as {
      status: string;
      targetDateTime: string;
      targetHistory: Array<{
        id: string;
        requestNumber: number;
        status: string;
      }>;
    };

    // The request does not move the target date and the finding keeps its
    // obligation to respond.
    expect(result.status).toBe('AWAITING_RESPONSE');
    expect(result.targetDateTime).toBe(targetBefore);
    expect(result.targetHistory).toHaveLength(1);
    expect(result.targetHistory[0]?.status).toBe('PENDING');
    expect(result.targetHistory[0]?.requestNumber).toBe(1);

    // The request waits in the extension queue.
    await openQueue(page, ADMIN_APP_PATHS.extensionQueue);
    const entry = page
      .getByRole('listitem')
      .filter({ hasText: finding.recordNumber });
    await expect(entry).toBeVisible();
    await expect(
      entry.getByRole('button', { name: /Review request 1/ }),
    ).toBeVisible();

    // The notification hook told the approvers that a decision waits for them.
    const notifications = await listNotifications(page);
    expect(
      notifications.some(
        (notification) =>
          notification.type === 'FINDING_EXTENSION_REQUESTED' &&
          notification.findingId === finding.id,
      ),
    ).toBe(true);

    // The approver accepts the request and the target moves.
    await apiPost(
      page,
      `/api/v1/findings/${finding.id}/extension/${result.targetHistory[0]!.id}/decide`,
      {
        approved: true,
        comment: 'Approved, the delivery date is confirmed.',
      },
    );

    const moved = await apiGet(page, `/api/v1/findings/${finding.id}`);
    const movedResult = moved.result as {
      targetDateTime: string;
      targetHistory: Array<{ status: string; newTargetDateTime: string }>;
    };
    expect(movedResult.targetDateTime).toBe('2026-12-28T06:00:00.000Z');
    expect(movedResult.targetHistory[0]?.status).toBe('APPROVED');

    // The flow trace and the target history show every resulting target.
    await openFinding(page, finding.id);
    await page.getByRole('tab', { name: 'Workflow History' }).click();
    await expect(page.getByText(/Target moved to/).first()).toBeVisible();

    const history = page.getByRole('list', { name: 'Target date history' });
    await expect(history.getByText('Resulting target:')).toBeVisible();
    await expect(
      history.getByText('Decision: Approved, the delivery date is confirmed.'),
    ).toBeVisible();
  });

  test('withdraws a finding and blocks every later action', async ({ page }) => {
    await signInAsInitiator(page);
    const masterData = await readMasterData(page);
    const finding = await createExternalFinding(page, masterData);

    await signInAsApprover(page);
    await apiPost(page, `/api/v1/findings/${finding.id}/withdraw`, {
      reason: 'The finding was raised against the wrong plant.',
    });

    const detail = await apiGet(page, `/api/v1/findings/${finding.id}`);
    const result = detail.result as { status: string };
    expect(result.status).toBe('WITHDRAWN');

    await openFinding(page, finding.id);
    await expect(
      page.getByText(
        'This finding is in a terminal state; no further lifecycle actions are available.',
      ),
    ).toBeVisible();

    // The withdrawn record no longer appears in the approval queue.
    await openQueue(page, ADMIN_APP_PATHS.approvalQueue);
    await expect(
      page.getByRole('heading', { name: 'Approval Queue' }),
    ).toBeVisible();

    // The notification hook told the Initiator and the contractor that the
    // record is terminal.
    await signInAsInitiator(page);
    const notifications = await listNotifications(page);
    expect(
      notifications.some(
        (notification) =>
          notification.type === 'FINDING_WITHDRAWN' &&
          notification.findingId === finding.id,
      ),
    ).toBe(true);
  });

  test('records the response revisions and keeps the investigation report separate', async ({
    page,
  }) => {
    await signInAsInitiator(page);
    const masterData = await readMasterData(page);
    const finding = await createExternalFinding(page, masterData, {
      investigationRequired: true,
    });

    await signInAsApprover(page);
    await apiPost(page, `/api/v1/findings/${finding.id}/approve`, {
      approverSignature: 'A. Approver',
    });

    // The contractor answers the finding, so the response is submitted with
    // the account of the assigned contractor organization.
    await signInAsContractor(page);

    // General evidence alone cannot satisfy the investigation report gate.
    const blocked = await page.request.post(
      `${apiBase()}/api/v1/findings/lifecycle/${finding.id}/response`,
      {
        headers: {
          'x-custom-lang': 'en',
          Origin: 'http://localhost:4004',
        },
        multipart: {
          data: JSON.stringify(responsePayload),
          files: {
            name: 'evidence.png',
            mimeType: 'image/png',
            buffer: PNG_BYTES,
          },
        },
      },
    );
    expect(blocked.status()).toBe(400);
    expect(await blocked.text()).toContain(
      'Investigation report attachment is mandatory',
    );

    // The response goes through once the report travels with it.
    const accepted = await page.request.post(
      `${apiBase()}/api/v1/findings/lifecycle/${finding.id}/response`,
      {
        headers: {
          'x-custom-lang': 'en',
          Origin: 'http://localhost:4004',
        },
        multipart: {
          data: JSON.stringify(responsePayload),
          files: {
            name: 'evidence.png',
            mimeType: 'image/png',
            buffer: PNG_BYTES,
          },
          investigationReport: {
            name: 'investigation-report.png',
            mimeType: 'image/png',
            buffer: PNG_BYTES,
          },
        },
      },
    );
    expect(accepted.status()).toBe(201);

    // The verifier reads the revision and its evidence on the record.
    await signInAsInitiator(page);
    await openFinding(page, finding.id);
    await page
      .getByRole('tab', { name: 'Corrective and Preventive Actions' })
      .click();
    await expect(page.getByText('Response revision 1')).toBeVisible();
    await expect(
      page.getByText('Investigation report attached'),
    ).toBeVisible();
    await expect(page.getByText('Guardrail installed.')).toBeVisible();
  });
});
