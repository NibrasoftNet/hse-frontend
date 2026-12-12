'use client';

import { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  WorkflowQueue,
  type WorkflowQueueTab,
} from '@workspace/ui/components/finding/workflow-queue';
import { toFindingRecord } from '@workspace/hse/finding-adapter';
import { useAuth } from '@workspace/hse/auth-context';
import { roleHasPermission } from '@workspace/hse/auth-client';
import { useFindingsList } from '@workspace/hse/use-findings';
import { errorMessage } from '@workspace/hse/api-errors';
import type { FindingRecord } from '@workspace/hse/finding-types';
import { PERMISSIONS } from '@workspace/hse/permissions';

const INITIATOR_TABS: WorkflowQueueTab[] = [
  {
    key: 'drafts',
    label: 'Drafts',
    statuses: ['DRAFT'],
  },
  {
    key: 'verification',
    label: 'Awaiting My Verification',
    statuses: ['RESPONSE_SUBMITTED', 'UNDER_VERIFICATION'],
  },
  {
    key: 'returned',
    label: 'Returned to Me',
    statuses: ['RETURNED'],
  },
];

const APPROVER_TABS: WorkflowQueueTab[] = [
  {
    key: 'approval',
    label: 'Pending My Approval',
    statuses: ['SUBMITTED'],
  },
  {
    key: 'returned',
    label: 'Returned to Me',
    statuses: ['RETURNED'],
  },
];

export default function ClientQueuesPage() {
  const router = useRouter();
  const { clientId } = useParams<{ clientId: string }>();
  const { role, session } = useAuth();
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const extensionTab = useMemo<WorkflowQueueTab>(
    () => ({
      key: 'extensions',
      label: 'Extension Requests',
      statuses: ['AWAITING_RESPONSE', 'VERIFIED_RETURNED', 'EXTENDED'],
      matches: (finding) =>
        finding.observerId === session?.user.id &&
        (finding.targetHistory ?? []).some((entry) => entry.status === 'PENDING'),
    }),
    [session?.user.id],
  );

  const tabs = useMemo<WorkflowQueueTab[]>(() => {
    const canApprove = roleHasPermission(role, PERMISSIONS.approveFinding);
    const canInitiate = roleHasPermission(role, PERMISSIONS.createFinding);

    if (canApprove && !canInitiate) {
      return [...APPROVER_TABS, extensionTab];
    }
    if (canInitiate && !canApprove) {
      return [...INITIATOR_TABS, extensionTab];
    }

    const merged = [...INITIATOR_TABS];
    for (const tab of APPROVER_TABS) {
      if (!merged.some((entry) => entry.key === tab.key)) {
        merged.push(tab);
      }
    }
    merged.push(extensionTab);
    return merged;
  }, [role, extensionTab]);

  const [activeTab, setActiveTab] = useState<string | undefined>(undefined);
  const currentTab = tabs.find((tab) => tab.key === activeTab) ?? tabs[0];

  const { data, isLoading, error } = useFindingsList({
    page,
    limit: pageSize,
    status: currentTab?.statuses ?? [],
    observerId:
      currentTab?.key === 'drafts' ||
      currentTab?.key === 'returned' ||
      currentTab?.key === 'verification' ||
      currentTab?.key === 'extensions'
        ? session?.user.id
        : undefined,
  });

  const findings = (data?.data ?? []).map((finding) =>
    toFindingRecord(finding),
  );

  return (
    <AuthorizedRoute
      title="Work queues"
      description="Your role-filtered finding queues. Open a finding to perform the permitted action."
      permissions={PERMISSIONS.clientWorkspace}
    >
      <WorkflowQueue
        tabs={tabs}
        activeTab={currentTab?.key ?? ''}
        onTabChange={(key) => {
          setActiveTab(key);
          setPage(1);
        }}
        findings={findings}
        loading={isLoading}
        error={error ? errorMessage(error, 'Unable to load the queues.') : null}
        onOpen={(finding: FindingRecord) =>
          router.push(`/${clientId}/findings/${finding.id}`)
        }
        emptyMessage="No findings are waiting in this queue."
        pagination={
          data?.meta
            ? {
                ...data.meta,
                onPageChange: setPage,
              }
            : undefined
        }
      />
    </AuthorizedRoute>
  );
}
