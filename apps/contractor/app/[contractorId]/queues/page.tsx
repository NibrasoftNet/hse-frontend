'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  WorkflowQueue,
  type WorkflowQueueTab,
} from '@workspace/ui/components/finding/workflow-queue';
import { toFindingRecord } from '@workspace/hse/finding-adapter';
import { useFindingsList } from '@workspace/hse';
import { errorMessage } from '@workspace/hse/api-errors';
import { PERMISSIONS } from '@workspace/hse/permissions';

/** The statuses a contractor can see at all: the records assigned to it. */
const ASSIGNED_STATUSES = [
  'AWAITING_RESPONSE',
  'VERIFIED_RETURNED',
  'RESPONSE_SUBMITTED',
  'UNDER_VERIFICATION',
];

/**
 * The contractor queues.
 *
 * Every queue applies the state filter of its own tab, and a tab that
 * collects its items by another rule than the status supplies the rule.
 */
const TABS: WorkflowQueueTab[] = [
  {
    key: 'assigned',
    label: 'Assigned',
    statuses: ASSIGNED_STATUSES,
  },
  {
    key: 'awaiting',
    label: 'Awaiting My Action',
    statuses: ['AWAITING_RESPONSE'],
  },
  {
    key: 'returned',
    label: 'Returned to Contractor',
    statuses: ['VERIFIED_RETURNED'],
  },
  {
    key: 'pending',
    label: 'Pending Verification',
    statuses: ['RESPONSE_SUBMITTED', 'UNDER_VERIFICATION'],
  },
  {
    key: 'overdue',
    label: 'Overdue',
    statuses: ASSIGNED_STATUSES,
    // A finding is overdue when its target date has passed while it is still
    // open and assigned to the contractor.
    matches: (finding) =>
      ASSIGNED_STATUSES.includes(finding.status) &&
      new Date(finding.targetDateTime).getTime() < Date.now(),
  },
  {
    key: 'extended',
    label: 'Extension Requests',
    statuses: ['AWAITING_RESPONSE', 'VERIFIED_RETURNED', 'EXTENDED'],
    // An extension request does not change the status of the finding: it keeps
    // the current target date and the obligation to respond. The tab collects
    // the findings that carry such a request.
    matches: (finding) => (finding.targetHistory ?? []).length > 0,
  },
  { key: 'closed', label: 'Closed', statuses: ['CLOSED'] },
];

export default function ContractorQueuesPage() {
  const router = useRouter();
  const { contractorId } = useParams<{ contractorId: string }>();
  const [tab, setTab] = useState('awaiting');
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const currentTab = TABS.find((entry) => entry.key === tab);

  const { data, isLoading, error: listError } = useFindingsList({
    page,
    limit: pageSize,
    status: currentTab?.statuses ?? [],
  });

  const findings = (data?.data ?? []).map((finding) =>
    toFindingRecord(finding),
  );

  return (
    <AuthorizedRoute title="Contractor Queues" permissions={PERMISSIONS.contractorWorkspace}>
      <div className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">
          The queues only show the findings assigned to your organization.
          Overdue items are flagged on each page against the target date.
        </p>

        <WorkflowQueue
          tabs={TABS}
          activeTab={tab}
          onTabChange={(key) => {
            setTab(key);
            setPage(1);
          }}
          findings={findings}
          loading={isLoading}
          error={
            listError
              ? errorMessage(listError, 'Unable to load the queue.')
              : null
          }
          onOpen={(finding) => router.push(`/${contractorId}/findings/${finding.id}`)}
          emptyMessage="No finding is waiting for your action."
          overdue
          pagination={
            data?.meta
              ? {
                  ...data.meta,
                  onPageChange: setPage,
                }
              : undefined
          }
          renderActions={(finding) =>
            finding.status === 'AWAITING_RESPONSE' ||
            finding.status === 'VERIFIED_RETURNED' ? (
              <button
                type="button"
                className="text-sm underline"
                onClick={() =>
                  router.push(`/${contractorId}/findings/${finding.id}/response`)
                }
              >
                {finding.status === 'VERIFIED_RETURNED'
                  ? 'Revise and resubmit'
                  : 'Prepare response'}
              </button>
            ) : null
          }
        />
      </div>
    </AuthorizedRoute>
  );
}
