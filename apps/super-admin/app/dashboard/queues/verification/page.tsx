'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  WorkflowQueue,
  type WorkflowQueueTab,
} from '@workspace/ui/components/finding/workflow-queue';
import {
  ClosureDialog,
  ReturnResponseDialog,
} from '@workspace/ui/components/finding/workflow-dialogs';
import { toFindingRecord } from '@workspace/hse/finding-adapter';
import { useFindingActions, useFindingsList } from '@workspace/hse';
import { errorMessage, mutationError } from '@workspace/hse/api-errors';
import type { FindingRecord } from '@workspace/hse/finding-types';
import { PERMISSIONS } from '@workspace/hse/permissions';

const TABS: WorkflowQueueTab[] = [
  {
    key: 'pending',
    label: 'Pending Verification',
    statuses: ['RESPONSE_SUBMITTED', 'UNDER_VERIFICATION'],
  },
  { key: 'returned', label: 'Returned to Contractor', statuses: ['VERIFIED_RETURNED'] },
  { key: 'closed', label: 'Closed', statuses: ['CLOSED'] },
];

type DialogKind = 'none' | 'close' | 'return';

export default function VerificationQueuePage() {
  const router = useRouter();
  const [tab, setTab] = useState('pending');
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [dialog, setDialog] = useState<DialogKind>('none');
  const [selected, setSelected] = useState<FindingRecord | null>(null);

  const { data, isLoading, error: listError } = useFindingsList({
    page,
    limit: pageSize,
    status: TABS.find((entry) => entry.key === tab)?.statuses ?? [],
  });

  const actions = useFindingActions(selected?.id ?? '');

  const findings = (data?.data ?? []).map((finding) =>
    toFindingRecord(finding),
  );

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
    <AuthorizedRoute title="Verification Queue" permissions={PERMISSIONS.verifyFinding}>
      <div className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">
          The verifier accepts the contractor response or returns it for
          revision. Only an accepted response closes the finding.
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
          emptyMessage="No response is waiting for verification."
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
            finding.status === 'RESPONSE_SUBMITTED' ? (
              <>
                <button
                  type="button"
                  className="text-sm underline"
                  onClick={() => {
                    setSelected(finding);
                    setDialog('close');
                  }}
                >
                  Accept and close
                </button>
                <button
                  type="button"
                  className="text-sm underline"
                  onClick={() => {
                    setSelected(finding);
                    setDialog('return');
                  }}
                >
                  Return response
                </button>
              </>
            ) : null
          }
        />

        {dialog === 'close' && selected ? (
          <ClosureDialog
            recordNumber={selected.recordNumber}
            busy={actions.close.isPending}
            error={mutationError(
              actions.close,
              'The finding could not be closed.',
            )}
            onCancel={() => {
              setDialog('none');
              setSelected(null);
            }}
            onConfirm={async (input) => {
              await run(() =>
                actions.close.mutateAsync({
                  preventiveCompletionTime: input.preventiveCompletionTime,
                  comment: input.comment,
                  verifierSignature: input.signature,
                }),
              );
            }}
          />
        ) : null}

        {dialog === 'return' && selected ? (
          <ReturnResponseDialog
            recordNumber={selected.recordNumber}
            busy={actions.returnToContractor.isPending}
            error={mutationError(
              actions.returnToContractor,
              'The response could not be returned.',
            )}
            onCancel={() => {
              setDialog('none');
              setSelected(null);
            }}
            onConfirm={async (input) => {
              await run(() =>
                actions.returnToContractor.mutateAsync({ reason: input.reason }),
              );
            }}
          />
        ) : null}
      </div>
    </AuthorizedRoute>
  );
}
