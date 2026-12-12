import type { APIRequestContext, Page } from '@playwright/test';

/**
 * The credentials of the Super Admin of the client organization.
 *
 * The Super Admin manages the users, the finding categories, the projects,
 * and the invitations. It holds no operational permission, so the journeys of
 * the finding workflow use the accounts below.
 */
export const E2E_ADMIN_EMAIL =
  process.env.E2E_ADMIN_EMAIL ?? 'frontend-admin@example.com';
export const E2E_ADMIN_PASSWORD =
  process.env.E2E_ADMIN_PASSWORD ?? 'FrontendPassword123!';

/**
 * The credentials of the Initiator of the client organization.
 *
 * The Initiator raises the findings, submits them for approval, and verifies
 * the responses of the contractor.
 */
export const E2E_INITIATOR_EMAIL =
  process.env.E2E_INITIATOR_EMAIL ?? 'e2e-initiator@example.com';
export const E2E_INITIATOR_PASSWORD =
  process.env.E2E_INITIATOR_PASSWORD ?? 'E2eInitiator123!';

/**
 * The credentials of the Approver of the client organization.
 *
 * The Approver reviews the findings, records the approval decisions, and
 * decides on the extension requests.
 */
export const E2E_APPROVER_EMAIL =
  process.env.E2E_APPROVER_EMAIL ?? 'e2e-approver@example.com';
export const E2E_APPROVER_PASSWORD =
  process.env.E2E_APPROVER_PASSWORD ?? 'E2eApprover123!';

/** The credentials of the contractor account used by the contractor journeys. */
export const E2E_CONTRACTOR_EMAIL =
  process.env.E2E_CONTRACTOR_EMAIL ?? 'contractor-e2e@example.com';
export const E2E_CONTRACTOR_PASSWORD =
  process.env.E2E_CONTRACTOR_PASSWORD ?? 'ContractorPassword123!';

/**
 * The Super-Approver of the client organization.
 *
 * The handover of the verification authority is only granted to a member that
 * holds the administration role of the client organization, so the journey
 * assigns the record to this account.
 */
export const E2E_VERIFIER_EMAIL =
  process.env.E2E_VERIFIER_EMAIL ?? 'superadmin@qafco.com';
export const E2E_VERIFIER_PASSWORD =
  process.env.E2E_VERIFIER_PASSWORD ?? 'ChangeMe123!';

/** The client organization of QAFCO. */
export const CLIENT_ORGANIZATION_ID =
  process.env.E2E_CLIENT_ORGANIZATION_ID ??
  'nHPSjN5PxwadmJ59AeDlyjBfAWw832fr';

/** The contractor organization of CCC. */
export const CONTRACTOR_ORGANIZATION_ID =
  process.env.E2E_CONTRACTOR_ORGANIZATION_ID ??
  'Fdwn934OhzCQ27X5yZ1yBtu142iPUohA';

const API = process.env.E2E_API_URL ?? 'http://localhost:5020';

/** The origin the page currently runs on. */
function originOf(page: Page): string {
  return new URL(page.url()).origin;
}

/**
 * Signs a browser session in through the API.
 *
 * The browser context keeps the session cookie, so the API calls that follow
 * run as the signed-in user.
 */
export async function signInThroughApi(
  page: Page,
  credentials: { email: string; password: string },
  organizationId: string,
) {
  // The browser starts on a blank page, which has no origin to send.
  if (!page.url().startsWith('http')) {
    await page.goto('/');
  }

  const origin = originOf(page);

  const signIn = await page.request.post(`${API}/api/auth/sign-in/email`, {
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    data: credentials,
  });
  if (!signIn.ok()) {
    throw new Error(`The sign-in failed with ${signIn.status()}`);
  }

  const activate = await page.request.post(
    `${API}/api/auth/organization/set-active`,
    {
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      data: { organizationId },
    },
  );
  if (!activate.ok()) {
    throw new Error(`The organization could not be activated: ${activate.status()}`);
  }
}

/** Signs the browser in as the Super Admin of the client organization. */
export async function signInAsAdmin(page: Page) {
  await signInThroughApi(
    page,
    { email: E2E_ADMIN_EMAIL, password: E2E_ADMIN_PASSWORD },
    CLIENT_ORGANIZATION_ID,
  );
}

/** The roles the journeys need inside the client organization. */
export type E2eRole = 'INITIATOR' | 'APPROVER' | 'SUPERADMIN' | 'CONTRACTOR';

/**
 * Creates the operational account of a journey when it does not exist yet.
 *
 * The finding workflow belongs to the Initiator and the Approver, so the
 * journeys need accounts of those roles. They are provisioned through the
 * administration API of the Super Admin, which is the only role that may
 * create the accounts of the organizations.
 */
export async function ensureMember(
  page: Page,
  account: { email: string; password: string; name: string; role: E2eRole },
) {
  await signInAsAdmin(page);

  const payload = await apiGet(
    page,
    `/api/v1/admin/users?organizationId=${CLIENT_ORGANIZATION_ID}`,
  );
  const members = (payload.result ?? []) as Array<{
    id: string;
    userId: string;
    role: string;
    user?: { email?: string };
  }>;

  const existing = members.find(
    (member) =>
      member.user?.email?.toLowerCase() === account.email.toLowerCase(),
  );

  if (!existing) {
    await apiPost(page, '/api/v1/admin/users', {
      name: account.name,
      email: account.email,
      password: account.password,
      organizationId: CLIENT_ORGANIZATION_ID,
      role: account.role,
    });
    return;
  }

  // The administration API addresses a user, not a membership, so the role of
  // an existing account is changed through the identifier of its user.
  if (existing.role !== account.role) {
    await apiPatch(page, `/api/v1/admin/users/${existing.userId}`, {
      role: account.role,
    });
  }
}

/** Signs the browser in as the Initiator of the client organization. */
export async function signInAsInitiator(page: Page) {
  await ensureMember(page, {
    email: E2E_INITIATOR_EMAIL,
    password: E2E_INITIATOR_PASSWORD,
    name: 'E2E Initiator',
    role: 'INITIATOR',
  });

  await signInThroughApi(
    page,
    { email: E2E_INITIATOR_EMAIL, password: E2E_INITIATOR_PASSWORD },
    CLIENT_ORGANIZATION_ID,
  );
}

/** Signs the browser in as the Approver of the client organization. */
export async function signInAsApprover(page: Page) {
  await ensureMember(page, {
    email: E2E_APPROVER_EMAIL,
    password: E2E_APPROVER_PASSWORD,
    name: 'E2E Approver',
    role: 'APPROVER',
  });

  await signInThroughApi(
    page,
    { email: E2E_APPROVER_EMAIL, password: E2E_APPROVER_PASSWORD },
    CLIENT_ORGANIZATION_ID,
  );
}

/** Signs the browser in as the contractor of the assigned organization. */
export async function signInAsContractor(page: Page) {
  await signInThroughApi(
    page,
    {
      email: E2E_CONTRACTOR_EMAIL,
      password: E2E_CONTRACTOR_PASSWORD,
    },
    CONTRACTOR_ORGANIZATION_ID,
  );
}

/**
 * Signs the browser in as the Super-Approver of the client organization.
 */
export async function signInAsVerifier(page: Page) {
  await signInThroughApi(
    page,
    {
      email: E2E_VERIFIER_EMAIL,
      password: E2E_VERIFIER_PASSWORD,
    },
    CLIENT_ORGANIZATION_ID,
  );
}

/**
 * Signs the browser in through the sign-in form and waits for the dashboard.
 *
 * The form is the journey of a member who types the credentials, so it is
 * used by the screens that a person reaches first. The persona journeys use
 * the API helpers above, because they switch between the accounts of the
 * workflow.
 */
export async function signInThroughForm(
  page: Page,
  credentials: { email?: string; password?: string } = {},
) {
  await page.goto('/sign-in');
  await page
    .getByLabel('Email address')
    .fill(credentials.email ?? E2E_INITIATOR_EMAIL);
  await page
    .getByLabel('Password')
    .fill(credentials.password ?? E2E_INITIATOR_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(/\/dashboard\//);
}

/** Reads a JSON payload from the backend with the browser session cookies. */
export async function apiGet(
  page: Page,
  path: string,
): Promise<Record<string, unknown>> {
  const response = await page.request.get(`${API}${path}`, {
    headers: { 'x-custom-lang': 'en', Origin: originOf(page) },
  });
  if (!response.ok()) {
    throw new Error(`GET ${path} failed with ${response.status()}`);
  }
  return (await response.json()) as Record<string, unknown>;
}

/** Posts a JSON payload to the backend with the browser session cookies. */
export async function apiPost(
  page: Page,
  path: string,
  body: unknown,
): Promise<Record<string, unknown>> {
  const response = await page.request.post(`${API}${path}`, {
    headers: {
      'x-custom-lang': 'en',
      Origin: originOf(page),
      'Content-Type': 'application/json',
    },
    data: body,
  });
  if (!response.ok()) {
    throw new Error(
      `POST ${path} failed with ${response.status()}: ${await response.text()}`,
    );
  }
  return (await response.json()) as Record<string, unknown>;
}

/** Patches a JSON payload to the backend with the browser session cookies. */
export async function apiPatch(
  page: Page,
  path: string,
  body: unknown,
): Promise<Record<string, unknown>> {
  const response = await page.request.patch(`${API}${path}`, {
    headers: {
      'x-custom-lang': 'en',
      Origin: originOf(page),
      'Content-Type': 'application/json',
    },
    data: body,
  });
  if (!response.ok()) {
    throw new Error(
      `PATCH ${path} failed with ${response.status()}: ${await response.text()}`,
    );
  }
  return (await response.json()) as Record<string, unknown>;
}

/**
 * Posts a JSON payload and returns the status code of the answer.
 *
 * The journeys use it for the actions that have to be refused, so the refusal
 * itself is the assertion.
 */
export async function apiPostExpectingFailure(
  page: Page,
  path: string,
  body: unknown,
): Promise<number> {
  const response = await page.request.post(`${API}${path}`, {
    headers: {
      'x-custom-lang': 'en',
      Origin: originOf(page),
      'Content-Type': 'application/json',
    },
    data: body,
  });
  return response.status();
}

/** One notification of the Notification Center of the signed-in user. */
export type E2eNotification = {
  type: string;
  findingId?: string | null;
  title: string;
  body: string;
  deepLink?: string | null;
};

/** Reads the notifications of the signed-in user. */
export async function listNotifications(
  page: Page,
): Promise<E2eNotification[]> {
  const payload = await apiGet(page, '/api/v1/notifications?limit=50');
  const result = payload.result as {
    data?: Array<{ notification?: E2eNotification }>;
  };

  return (result.data ?? [])
    .map((recipient) => recipient.notification)
    .filter((notification): notification is E2eNotification =>
      Boolean(notification),
    );
}

/** Finds the identifier of a user of the client organization. */
export async function findUserId(
  page: Page,
  email: string,
  organizationId: string = CLIENT_ORGANIZATION_ID,
): Promise<string> {
  const payload = await apiGet(
    page,
    `/api/v1/admin/users?organizationId=${organizationId}`,
  );
  const members = (payload.result ?? []) as Array<{
    userId: string;
    user?: { email?: string };
  }>;

  const member = members.find(
    (entry) => entry.user?.email?.toLowerCase() === email.toLowerCase(),
  );

  if (!member) {
    throw new Error(`The user ${email} is not a member of the organization.`);
  }

  return member.userId;
}

/** A one-pixel PNG, small enough to travel with every request. */
export const PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

/**
 * Submits the contractor response of a finding.
 *
 * The response travels as a multipart request, so the evidence can travel with
 * it.
 */
export async function submitContractorResponse(
  page: Page,
  findingId: string,
  options: {
    investigationReport?: boolean;
    correctiveAction?: string;
    preventiveAction?: string;
  } = {},
): Promise<number> {
  const response = await page.request.post(
    `${API}/api/v1/findings/lifecycle/${findingId}/response`,
    {
      headers: {
        'x-custom-lang': 'en',
        Origin: originOf(page),
      },
      multipart: {
        data: JSON.stringify({
          correctiveAction:
            options.correctiveAction ?? 'Guardrail installed.',
          preventiveAction:
            options.preventiveAction ?? 'Weekly inspection added.',
          completionTime: '2026-12-04T06:00:00.000Z',
          supervisorSignature: 'S. Supervisor',
        }),
        files: {
          name: 'evidence.png',
          mimeType: 'image/png',
          buffer: PNG_BYTES,
        },
        ...(options.investigationReport
          ? {
              investigationReport: {
                name: 'investigation-report.png',
                mimeType: 'image/png',
                buffer: PNG_BYTES,
              },
            }
          : {}),
      },
    },
  );

  return response.status();
}

export type E2eMasterData = {
  projectId: string;
  areaId: string;
  categoryId: string;
  subcategoryId: string;
  contractorId: string;
  findingType: string;
  potentialConsequence: string;
  projectPhase: string;
};

/** Reads the master data the platform was seeded with. */
export async function readMasterData(
  page: Page,
): Promise<E2eMasterData> {
  const projects = await apiGet(page, '/api/v1/projects');
  const areas = await apiGet(page, '/api/v1/master-data/areas');
  const categories = await apiGet(page, '/api/v1/findings/categories');
  const contractors = await apiGet(page, '/api/v1/master-data/contractors');
  const values = await apiGet(page, '/api/v1/master-data/values');

  const projectList = (projects.result ?? []) as Array<{ id: string }>;
  const areaList = (areas.result ?? []) as Array<{ id: string }>;
  const categoryList = (categories.result ?? []) as Array<{
    id: string;
    parentId?: string | null;
    type?: string;
  }>;
  const contractorList = (contractors.result ?? []) as Array<{ id: string }>;
  const valueList = (values.result ?? []) as Array<{
    type: string;
    value: string;
  }>;

  const mainCategory = categoryList.find((category) => !category.parentId);
  const subcategory = categoryList.find(
    (category) => category.parentId === mainCategory?.id,
  );

  const valueOf = (type: string) =>
    valueList.find((entry) => entry.type === type)?.value ?? '';

  return {
    projectId: projectList[0]?.id ?? '',
    areaId: areaList[0]?.id ?? '',
    categoryId: mainCategory?.id ?? '',
    subcategoryId: subcategory?.id ?? '',
    contractorId: contractorList[0]?.id ?? '',
    findingType: valueOf('finding_type'),
    potentialConsequence: valueOf('consequence'),
    projectPhase: valueOf('project_phase'),
  };
}

/**
 * Creates an external finding through the API and returns its identifier and
 * record number.
 */
export async function createExternalFinding(
  page: Page,
  masterData: E2eMasterData,
  overrides: Record<string, unknown> = {},
): Promise<{ id: string; recordNumber: string }> {
  const payload = {
    classification: 'EXTERNAL',
    assignmentMode: 'DIRECT_CONTRACTOR',
    projectId: masterData.projectId,
    findingDateTime: '2026-12-01T06:00:00.000Z',
    areaId: masterData.areaId,
    place: 'Plant 1 Compressor House',
    contractorId: masterData.contractorId,
    supervisorAvailable: true,
    safetyOfficerAvailable: false,
    investigationRequired: false,
    targetDateTime: '2026-12-20T06:00:00.000Z',
    findingType: masterData.findingType || 'Unsafe Condition',
    categoryId: masterData.categoryId,
    subcategoryId: masterData.subcategoryId || undefined,
    potentialConsequence: masterData.potentialConsequence || 'Minor',
    consequenceExplanation: 'Minor injury',
    activity: 'Routine inspection',
    description: 'A guardrail was missing on the working platform.',
    immediateRectification: 'The area was barricaded.',
    projectPhase: masterData.projectPhase || 'Construction',
    asDraft: false,
    ...overrides,
  };

  const response = await page.request.post(`${API}/api/v1/findings`, {
    headers: {
      'x-custom-lang': 'en',
      Origin: originOf(page),
    },
    // The create endpoint is multipart: the JSON body travels in the `data`
    // field so the evidence can travel with it.
    multipart: {
      data: JSON.stringify(payload),
    },
  });

  if (!response.ok()) {
    throw new Error(
      `The finding could not be created: ${response.status()} ${await response.text()}`,
    );
  }

  const body = (await response.json()) as {
    result?: { id: string; recordNumber: string };
  };
  const result = body.result!;
  return { id: result.id, recordNumber: result.recordNumber };
}

/** The routes of the operational screens of the Super Admin application. */
export const ADMIN_APP_PATHS = {
  register: '/dashboard/findings',
  newFinding: '/dashboard/findings/new',
  finding: (id: string) => `/dashboard/findings/${id}`,
  approvalQueue: '/dashboard/queues/approval',
  extensionQueue: '/dashboard/queues/extensions',
  verificationQueue: '/dashboard/queues/verification',
} as const;

/** The routes of the operational screens of the Contractor application. */
export const CONTRACTOR_APP_PATHS = {
  findings: `/${CONTRACTOR_ORGANIZATION_ID}/findings`,
  finding: (id: string) => `/${CONTRACTOR_ORGANIZATION_ID}/findings/${id}`,
  queues: `/${CONTRACTOR_ORGANIZATION_ID}/queues`,
} as const;

/** Opens a finding on the details screen of the running application. */
export async function openFinding(page: Page, id: string) {
  await page.goto(ADMIN_APP_PATHS.finding(id));
  await page.waitForLoadState('networkidle');
}

/** Opens a finding on the details screen of the Contractor application. */
export async function openContractorFinding(page: Page, id: string) {
  await page.goto(CONTRACTOR_APP_PATHS.finding(id));
  await page.waitForLoadState('networkidle');
}

/** Waits for the queue list to settle. */
export async function openQueue(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
}

export function apiBase(): string {
  return API;
}

export function apiOrigin(): string {
  return API;
}

export type { APIRequestContext };
