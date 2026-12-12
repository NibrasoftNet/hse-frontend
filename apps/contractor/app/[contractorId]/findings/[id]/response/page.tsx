'use client';

import { useParams, useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import { ContractorResponseForm } from '@workspace/ui/components/finding/contractor-response-form';
import { toFindingRecord } from '@workspace/hse/finding-adapter';
import { useFinding, useFindingActions } from '@workspace/hse';
import { errorMessage, mutationError } from '@workspace/hse/api-errors';
import { getDownloadLink } from '@workspace/hse/files-service';
import type { EvidenceAttachment } from '@workspace/hse/finding-types';
import { PERMISSIONS } from '@workspace/hse/permissions';

/**
 * The contractor response screen.
 *
 * The response lives on its own route so the finding details stay a read-only
 * record. The form is a multi-step wizard because a response carries the
 * corrective action, the preventive action, the evidence, and the signature.
 */
export default function ContractorResponsePage() {
  const router = useRouter();
  const params = useParams<{ contractorId: string; id: string }>();
  const { contractorId, id } = params;
  const { data: finding, isLoading, error } = useFinding(id);
  const actions = useFindingActions(id);

  const record = finding ? toFindingRecord(finding) : undefined;
  const findingPath = `/${contractorId}/findings/${id}`;

  const canRespond =
    finding?.status === 'AWAITING_RESPONSE' ||
    finding?.status === 'VERIFIED_RETURNED';

  const handleDownload = async (attachment: EvidenceAttachment) => {
    const { url } = await getDownloadLink(attachment.fileId);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  if (isLoading || !record || !finding) {
    return (
      <AuthorizedRoute
        title="Prepare the response"
        permissions={PERMISSIONS.contractorWorkspace}
      >
        <p className="text-muted-foreground py-8 text-center">
          Loading the finding…
        </p>
      </AuthorizedRoute>
    );
  }

  if (!canRespond) {
    return (
      <AuthorizedRoute
        title="Prepare the response"
        permissions={PERMISSIONS.contractorWorkspace}
      >
        <p className="text-muted-foreground text-sm">
          This finding is not waiting for a response. Only a finding that is
          awaiting a response or was returned to the contractor can be
          answered.
        </p>
      </AuthorizedRoute>
    );
  }

  return (
    <AuthorizedRoute
      title={`Prepare the response — ${finding.recordNumber}`}
      permissions={PERMISSIONS.contractorWorkspace}
    >
      <div className="flex flex-col gap-6">
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {errorMessage(error, 'The finding could not be loaded.')}
          </p>
        ) : null}

        <ContractorResponseForm
          recordNumber={finding.recordNumber}
          investigationRequired={record.investigationRequired}
          attachments={record.attachments ?? []}
          busy={actions.submitResponse.isPending}
          error={mutationError(
            actions.submitResponse,
            'The response was not submitted.',
          )}
          onDownload={handleDownload}
          onCancel={() => router.push(findingPath)}
          onSubmit={async (values, evidenceFiles, investigationReport) => {
            try {
              await actions.submitResponse.mutateAsync({
                dto: {
                  correctiveAction: values.correctiveAction,
                  preventiveAction: values.preventiveAction,
                  completionTime: values.completionTime,
                  supervisorSignature: values.supervisorSignature,
                  comment: values.comment,
                },
                files: evidenceFiles,
                investigationReport,
              });
              router.push(findingPath);
            } catch {
              // The mutation holds the message of the failure.
            }
          }}
        />
      </div>
    </AuthorizedRoute>
  );
}
