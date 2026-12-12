'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  WorkflowQueue,
  type WorkflowQueueTab,
} from '@workspace/ui/components/finding/workflow-queue';
import { toFindingRecord } from '@workspace/hse/finding-adapter';
import { useFindingsList } from '@workspace/hse';
import { errorMessage } from '@workspace/hse/api-errors';
import { PERMISSIONS } from '@workspace/hse/permissions';

const TABS: WorkflowQueueTab[] = [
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
  { key: 'extended', label: 'Extension Requested', statuses: ['EXTENDED'] },
  { key: 'closed', label: 'Closed', statuses: ['CLOSED'] },
];

export default function ContractorQueuePage() {
  const router = useRouter();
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
          The queues show findings assigned to your organization. Overdue
          badges flag items past the target date.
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
          onOpen={(finding) => router.push(`/dashboard/findings/${finding.id}`)}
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
                  router.push(`/dashboard/findings/${finding.id}/response`)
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
