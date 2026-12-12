import type {
  EvidenceAttachment,
  FindingRecord,
  FindingResponseAttachment,
  ResponseRevision,
  WorkflowEvent,
} from '@workspace/hse/finding-types';

export function buildFinding(
  overrides: Partial<FindingRecord> = {},
): FindingRecord {
  return {
    id: 'finding-1',
    recordNumber: 'HSE-FR-00001',
    status: 'SUBMITTED',
    classification: 'EXTERNAL',
    assignmentMode: 'DIRECT_CONTRACTOR',
    organizationId: 'org-1',
    projectId: 'project-1',
    project: { id: 'project-1', name: 'QatarEnergy Urea Project' },
    observerId: 'user-1',
    observer: { id: 'user-1', name: 'Amina Observer' },
    areaId: 'area-1',
    area: { id: 'area-1', name: 'Area 1' },
    place: 'Plant 1 Compressor House',
    contractorId: 'contractor-1',
    contractor: { id: 'contractor-1', name: 'CCC' },
    supervisorAvailable: true,
    safetyOfficerAvailable: false,
    investigationRequired: false,
    findingDateTime: '2026-12-01T06:00:00.000Z',
    targetDateTime: '2026-12-15T06:00:00.000Z',
    findingType: 'Unsafe Condition',
    categoryId: 'category-1',
    category: { id: 'category-1', name: 'Working at Height', type: 'hazard' },
    subcategoryId: 'subcategory-1',
    subcategory: { id: 'subcategory-1', name: 'Scaffolding' },
    potentialConsequence: 'Serious',
    consequenceExplanation: '<p>Fatality</p>',
    activity: 'Scaffolding inspection',
    description: '<p>Missing guardrail on the platform</p>',
    immediateRectification: '<p>Barrier installed</p>',
    projectPhase: 'Construction',
    submittedAt: '2026-12-01T07:00:00.000Z',
    closedAt: null,
    createdAt: '2026-12-01T06:30:00.000Z',
    updatedAt: '2026-12-01T07:00:00.000Z',
    daysOpen: 6,
    revisionNumber: 0,
    lineageParentId: null,
    comments: [],
    workflowEvents: [],
    targetHistory: [],
    attachments: [],
    responseAttachments: [],
    responseRevisions: [],
    ...overrides,
  };
}

export function buildAttachment(
  overrides: Partial<EvidenceAttachment> = {},
): EvidenceAttachment {
  return {
    id: 'attachment-1',
    fileId: 'file-1',
    purpose: 'INITIAL_EVIDENCE',
    visibility: 'SHARED',
    createdAt: '2026-12-01T06:30:00.000Z',
    annotations: null,
    file: {
      id: 'file-1',
      mimeType: 'image/png',
      originalName: 'photo.png',
      size: 2048,
    },
    ...overrides,
  };
}

export function buildResponseAttachment(
  overrides: Partial<FindingResponseAttachment> = {},
): FindingResponseAttachment {
  return {
    id: 'response-attachment-1',
    lifecycleId: 'revision-1',
    cycleNumber: 1,
    fileId: 'file-2',
    purpose: 'RESPONSE_EVIDENCE',
    visibility: 'SHARED',
    createdAt: '2026-12-05T06:30:00.000Z',
    annotations: null,
    file: {
      id: 'file-2',
      mimeType: 'image/png',
      originalName: 'corrected.png',
      size: 4096,
    },
    ...overrides,
  };
}

export function buildRevision(
  overrides: Partial<ResponseRevision> = {},
): ResponseRevision {
  return {
    id: 'revision-1',
    cycleNumber: 1,
    status: 'RESPONSE_SUBMITTED',
    correctiveAction: 'Guardrail installed on the platform.',
    preventiveAction: 'Weekly scaffold inspection added to the plan.',
    completionTime: '2026-12-04T06:00:00.000Z',
    supervisorSignature: 'data:image/png;base64,signature',
    investigationReportFileId: null,
    comment: 'Cycle response submitted.',
    submittedBy: { id: 'contractor-user-1', name: 'Contractor Supervisor' },
    submittedAt: '2026-12-04T07:00:00.000Z',
    ...overrides,
  };
}

export function buildEvent(
  overrides: Partial<WorkflowEvent> = {},
): WorkflowEvent {
  return {
    id: 'event-1',
    action: 'SUBMIT',
    fromStatus: null,
    toStatus: 'SUBMITTED',
    comment: 'Finding submitted for approval.',
    createdAt: '2026-12-01T07:00:00.000Z',
    createdBy: { id: 'user-1', name: 'Amina Observer' },
    ...overrides,
  };
}
