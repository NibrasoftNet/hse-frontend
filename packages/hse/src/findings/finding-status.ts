const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Pending Approval',
  APPROVED: 'Approved',
  RETURNED: 'Returned to Initiator',
  REJECTED: 'Rejected',
  AWAITING_RESPONSE: 'Awaiting Contractor Response',
  RESPONSE_SUBMITTED: 'Pending Verification',
  UNDER_VERIFICATION: 'Under Verification',
  VERIFIED_RETURNED: 'Returned to Contractor',
  EXTENDED: 'Extension Requested',
  CLOSED: 'Closed',
  WITHDRAWN: 'Withdrawn',
};

const STATUS_VARIANTS: Record<
  string,
  'default' | 'secondary' | 'destructive' | 'outline'
> = {
  DRAFT: 'secondary',
  SUBMITTED: 'outline',
  APPROVED: 'default',
  RETURNED: 'outline',
  REJECTED: 'destructive',
  AWAITING_RESPONSE: 'outline',
  RESPONSE_SUBMITTED: 'default',
  UNDER_VERIFICATION: 'default',
  VERIFIED_RETURNED: 'outline',
  EXTENDED: 'outline',
  CLOSED: 'secondary',
  WITHDRAWN: 'destructive',
};

/** The statuses that accept no further lifecycle transition. */
export const TERMINAL_STATUSES = ['CLOSED', 'REJECTED', 'WITHDRAWN'] as const;

export function statusLabel(status?: string | null): string {
  if (!status) return 'Unknown';
  return STATUS_LABELS[status] ?? status;
}

export function statusVariant(
  status?: string | null,
): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (!status) return 'outline';
  return STATUS_VARIANTS[status] ?? 'outline';
}

export function isTerminalStatus(status?: string | null): boolean {
  return TERMINAL_STATUSES.includes(
    (status ?? '') as (typeof TERMINAL_STATUSES)[number],
  );
}

/** The queue a finding sits in for the given role. */
export type FindingQueue =
  | 'drafts'
  | 'pending-approval'
  | 'returned'
  | 'awaiting-contractor'
  | 'pending-verification'
  | 'extensions'
  | 'closed';

export const APPROVAL_QUEUE_STATUSES = ['SUBMITTED'] as const;
export const RETURNED_QUEUE_STATUSES = ['RETURNED'] as const;
export const CONTRACTOR_QUEUE_STATUSES = [
  'AWAITING_RESPONSE',
  'VERIFIED_RETURNED',
] as const;
export const VERIFICATION_QUEUE_STATUSES = ['RESPONSE_SUBMITTED'] as const;
/**
 * The statuses a finding can hold while an extension request is open.
 *
 * An extension request keeps the contractor's obligation to respond, so the
 * finding stays in its awaiting-response status until the request is decided.
 */
export const EXTENSION_QUEUE_STATUSES = [
  'AWAITING_RESPONSE',
  'VERIFIED_RETURNED',
  'EXTENDED',
] as const;

export function queueForStatus(status?: string | null): FindingQueue | null {
  switch (status) {
    case 'DRAFT':
      return 'drafts';
    case 'SUBMITTED':
      return 'pending-approval';
    case 'RETURNED':
      return 'returned';
    case 'AWAITING_RESPONSE':
    case 'VERIFIED_RETURNED':
      return 'awaiting-contractor';
    case 'RESPONSE_SUBMITTED':
    case 'UNDER_VERIFICATION':
      return 'pending-verification';
    case 'EXTENDED':
      return 'extensions';
    case 'CLOSED':
      return 'closed';
    default:
      return null;
  }
}

/**
 * The flow badge summarises the deviations of a lifecycle: how many times the
 * finding was returned, rejected, withdrawn, or had an approved extension.
 */
export type FlowSummary = {
  returns: number;
  extensions: number;
  rejections: number;
  withdrawals: number;
  approvals: number;
};

export function summarizeFlow(
  events: Array<{ action?: string | null; toStatus?: string | null }> = [],
): FlowSummary {
  const summary: FlowSummary = {
    returns: 0,
    extensions: 0,
    rejections: 0,
    withdrawals: 0,
    approvals: 0,
  };

  for (const event of events) {
    const action = (event.action ?? '').toUpperCase();
    const toStatus = (event.toStatus ?? '').toUpperCase();
    if (action.includes('RETURN') || toStatus === 'RETURNED' || toStatus === 'VERIFIED_RETURNED') {
      summary.returns += 1;
    }
    if (action.includes('EXTENSION_APPROVED') || toStatus === 'EXTENDED') {
      summary.extensions += 1;
    }
    if (action.includes('REJECT') || toStatus === 'REJECTED') {
      summary.rejections += 1;
    }
    if (action.includes('WITHDRAW') || toStatus === 'WITHDRAWN') {
      summary.withdrawals += 1;
    }
    if (action.includes('APPROVE') && !action.includes('EXTENSION')) {
      summary.approvals += 1;
    }
  }

  return summary;
}

/** A short label such as `Returned (2) → Extended (1)` for the flow badge. */
export function flowBadgeLabel(summary: FlowSummary): string {
  const parts: string[] = [];
  if (summary.returns > 0) parts.push(`Returned (${summary.returns})`);
  if (summary.extensions > 0) parts.push(`Extended (${summary.extensions})`);
  if (summary.rejections > 0) parts.push(`Rejected (${summary.rejections})`);
  if (summary.withdrawals > 0) parts.push(`Withdrawn (${summary.withdrawals})`);
  if (parts.length === 0) return 'Straightforward';
  return parts.join(' → ');
}

export function flowBadgeVariant(
  summary: FlowSummary,
): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (summary.rejections > 0 || summary.withdrawals > 0) return 'destructive';
  if (summary.returns > 0 || summary.extensions > 0) return 'outline';
  return 'secondary';
}
