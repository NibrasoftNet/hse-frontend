'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  WorkflowQueue,
  type WorkflowQueueTab,
} from '@workspace/ui/components/finding/workflow-queue';
import { ExtensionDecisionDialog } from '@workspace/ui/components/finding/workflow-dialogs';
import { toFindingRecord } from '@workspace/hse/finding-adapter';
import {
  EXTENSION_QUEUE_STATUSES,
  useFindingActions,
  useFindingsList,
} from '@workspace/hse';
import { errorMessage, mutationError } from '@workspace/hse/api-errors';
import type { FindingRecord } from '@workspace/hse/finding-types';
import { formatSiteDateTime } from '@workspace/ui/lib/site-time';
import { PERMISSIONS } from '@workspace/hse/permissions';
import { useAuth } from '@workspace/hse/auth-context';

const TABS: WorkflowQueueTab[] = [
  { key: 'pending', label: 'Pending Review', statuses: [] },
  { key: 'reviewed', label: 'Reviewed', statuses: [] },
];

/** The latest extension request of a finding, whatever its decision is. */
function latestRequest(finding: FindingRecord) {
  return (finding.targetHistory ?? []).slice(-1)[0];
}

export default function ExtensionQueuePage() {
  const router = useRouter();
  const { session } = useAuth();
  const issuerId = session?.user.id;
  const [tab, setTab] = useState('pending');
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [selected, setSelected] = useState<FindingRecord | null>(null);

  // A request never changes the status of the finding: it keeps the current
  // target date and the contractor keeps its obligation to respond. The queue
  // therefore collects the findings that carry an extension request.
  const { data, isLoading, error: listError } = useFindingsList({
    page,
    limit: pageSize,
    status: [...EXTENSION_QUEUE_STATUSES],
    observerId: issuerId,
  });

  const actions = useFindingActions(selected?.id ?? '');

  const findings = (data?.data ?? [])
    .map((finding) => toFindingRecord(finding))
    .filter((finding) => finding.observerId === issuerId);

  const pendingReview = useMemo(
    () =>
      findings.filter(
        (finding) => latestRequest(finding)?.status === 'PENDING',
      ),
    [findings],
  );

  const reviewed = useMemo(
    () =>
      findings.filter((finding) => {
        const request = latestRequest(finding);
        return request !== undefined && request.status !== 'PENDING';
      }),
    [findings],
  );

  const visible = tab === 'pending' ? pendingReview : reviewed;

  const tabs = TABS;

  const pendingEntries = useMemo(
    () =>
      (selected?.targetHistory ?? []).filter(
        (entry) => entry.status === 'PENDING',
      ),
    [selected],
  );

  const pending = pendingEntries[pendingEntries.length - 1];

  return (
    <AuthorizedRoute title="Extension Requests" permissions={PERMISSIONS.reviewExtension}>
      <div className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">
          Review extension requests for findings you raised. The current target
          date stays in place until you approve a request.
        </p>

        <WorkflowQueue
          tabs={tabs}
          activeTab={tab}
          onTabChange={(key) => {
            setTab(key);
            setPage(1);
          }}
          findings={visible}
          loading={isLoading}
          error={
            listError
              ? errorMessage(listError, 'Unable to load the queue.')
              : null
          }
          onOpen={(finding) => router.push(`/dashboard/findings/${finding.id}`)}
          emptyMessage="No extension request is waiting for review."
          pagination={
            data?.meta
              ? {
                  ...data.meta,
                  onPageChange: setPage,
                }
              : undefined
          }
          renderActions={(finding) => {
            const entry = (finding.targetHistory ?? [])
              .filter((item) => item.status === 'PENDING')
              .pop();
            if (!entry) return null;
            return (
              <button
                type="button"
                className="text-sm underline"
                onClick={() => setSelected(finding)}
              >
                Review request {entry.requestNumber}
              </button>
            );
          }}
        />

        {selected && pending ? (
          <ExtensionDecisionDialog
            recordNumber={selected.recordNumber}
            requestNumber={pending.requestNumber}
            previousTarget={formatSiteDateTime(pending.oldTargetDateTime)}
            proposedTarget={formatSiteDateTime(pending.newTargetDateTime)}
            reason={pending.reason}
            busy={actions.decideExtension.isPending}
            error={mutationError(
              actions.decideExtension,
              'The decision could not be recorded.',
            )}
            onCancel={() => setSelected(null)}
            onConfirm={async (input) => {
              try {
                await actions.decideExtension.mutateAsync({
                  extensionId: pending.id,
                  approved: input.approved,
                  comment: input.comment,
                });
                setSelected(null);
              } catch {
                // The mutation holds the message of the failure.
              }
            }}
          />
        ) : null}
      </div>
    </AuthorizedRoute>
  );
}
