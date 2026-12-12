'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  WorkflowQueue,
  type WorkflowQueueTab,
} from '@workspace/ui/components/finding/workflow-queue';
import { ApprovalDecisionDialog } from '@workspace/ui/components/finding/workflow-dialogs';
import { toFindingRecord } from '@workspace/hse/finding-adapter';
import { useFindingActions, useFindingsList } from '@workspace/hse';
import { useAuth } from '@workspace/hse/auth-context';
import { errorMessage, mutationError } from '@workspace/hse/api-errors';
import type { FindingRecord } from '@workspace/hse/finding-types';
import { PERMISSIONS } from '@workspace/hse/permissions';

const TABS: WorkflowQueueTab[] = [
  { key: 'pending', label: 'Pending Approval', statuses: ['SUBMITTED'] },
  { key: 'returned', label: 'Returned', statuses: ['RETURNED'] },
  { key: 'rejected', label: 'Rejected', statuses: ['REJECTED'] },
  { key: 'approved', label: 'Approved', statuses: ['APPROVED'] },
];

type DialogKind = 'none' | 'approve' | 'return' | 'reject';

export default function ApprovalQueuePage() {
  const router = useRouter();
  const [tab, setTab] = useState('pending');
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [dialog, setDialog] = useState<DialogKind>('none');
  const [selected, setSelected] = useState<FindingRecord | null>(null);
  const { session } = useAuth();

  const statuses = useMemo(
    () => TABS.find((entry) => entry.key === tab)?.statuses ?? [],
    [tab],
  );

  const { data, isLoading, error: listError } = useFindingsList({
    page,
    limit: pageSize,
    status: statuses,
  });

  const actions = useFindingActions(selected?.id ?? '');

  const findings = (data?.data ?? []).map((finding) =>
    toFindingRecord(finding),
  );

  const openDialog = (finding: FindingRecord, kind: DialogKind) => {
    setSelected(finding);
    setDialog(kind);
  };

  // The message of a failure is read from the state of the mutation of the
  // action, so the screen never keeps a copy of the error of a request.
  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      setDialog('none');
      setSelected(null);
    } catch {
      // The mutation holds the message of the failure.
    }
  };

  return (
    <AuthorizedRoute title="Approval Queue" permissions={PERMISSIONS.approveFinding}>
      <div className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">
          The first recorded decision wins. A finding that was already
          approved, returned, or rejected no longer accepts another action.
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
            listError ? errorMessage(listError, 'Unable to load the queue.') : null
          }
          onOpen={(finding) => router.push(`/dashboard/findings/${finding.id}`)}
          emptyMessage="No findings are waiting in this queue."
          pagination={
            data?.meta
              ? {
                  ...data.meta,
                  onPageChange: setPage,
                }
              : undefined
          }
          renderActions={(finding) =>
            finding.status === 'SUBMITTED' &&
            finding.observerId !== session?.user?.id ? (
              <>
                <button
                  type="button"
                  className="text-sm underline"
                  onClick={() => openDialog(finding, 'approve')}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="text-sm underline"
                  onClick={() => openDialog(finding, 'return')}
                >
                  Return
                </button>
                <button
                  type="button"
                  className="text-destructive text-sm underline"
                  onClick={() => openDialog(finding, 'reject')}
                >
                  Reject
                </button>
              </>
            ) : null
          }
        />

        {dialog !== 'none' && selected ? (
          <ApprovalDecisionDialog
            action={dialog}
            recordNumber={selected.recordNumber}
            busy={
              actions.approve.isPending ||
              actions.returnToInitiator.isPending ||
              actions.reject.isPending
            }
            error={mutationError(
              dialog === 'approve'
                ? actions.approve
                : dialog === 'return'
                  ? actions.returnToInitiator
                  : actions.reject,
              'The decision could not be recorded.',
            )}
            onCancel={() => {
              setDialog('none');
              setSelected(null);
            }}
            onConfirm={async (input) => {
              if (dialog === 'approve') {
                await run(() =>
                  actions.approve.mutateAsync({
                    signature: input.signature ?? '',
                    comment: input.comment,
                  }),
                );
                return;
              }
              if (dialog === 'return') {
                await run(() =>
                  actions.returnToInitiator.mutateAsync({
                    reason: input.reason ?? '',
                  }),
                );
                return;
              }
              await run(() =>
                actions.reject.mutateAsync({ reason: input.reason ?? '' }),
              );
            }}
          />
        ) : null}
      </div>
    </AuthorizedRoute>
  );
}
