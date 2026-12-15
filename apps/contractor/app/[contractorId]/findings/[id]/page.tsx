'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import { FindingDetails } from '@workspace/ui/components/finding/finding-details';
import { EvidenceManager } from '@workspace/ui/components/finding/evidence-manager';
import { ResponseRevisions } from '@workspace/ui/components/finding/response-revisions';
import { FlowTracePanel } from '@workspace/ui/components/finding/flow-trace-panel';
import { TargetHistoryCard } from '@workspace/ui/components/finding/target-history';
import { ExtensionRequestDialog } from '@workspace/ui/components/finding/workflow-dialogs';
import { OfficialRecordDownloadButton } from '@workspace/ui/components/reports/official-record-download-button';
import { toFindingRecord } from '@workspace/hse/finding-adapter';
import { useFinding, useFindingActions } from '@workspace/hse';
import { errorMessage, mutationError } from '@workspace/hse/api-errors';
import { getDownloadLink } from '@workspace/hse/files-service';
import { formatSiteDateTime } from '@workspace/ui/lib/site-time';
import type {
  EvidenceAttachment,
  FindingResponseAttachment,
} from '@workspace/hse/finding-types';
import { PERMISSIONS } from '@workspace/hse/permissions';

export default function ContractorFindingDetailsPage() {
  const params = useParams<{ contractorId: string; id: string }>();
  const { contractorId, id } = params;
  const { data: finding, isLoading, error } = useFinding(id);
  const actions = useFindingActions(id);
  const [showExtension, setShowExtension] = useState(false);
  const responsePath = `/${contractorId}/findings/${id}/response`;

  const record = finding ? toFindingRecord(finding) : undefined;

  const handleDownload = async (attachment: EvidenceAttachment) => {
    const { url } = await getDownloadLink(attachment.fileId);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadResponse = async (
    attachment: FindingResponseAttachment,
  ) => {
    const { url } = await getDownloadLink(attachment.fileId);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const canRespond =
    finding?.status === 'AWAITING_RESPONSE' ||
    finding?.status === 'VERIFIED_RETURNED';

  const canRequestExtension =
    finding?.status === 'AWAITING_RESPONSE' ||
    finding?.status === 'VERIFIED_RETURNED';

  if (isLoading || !record || !finding) {
    return (
      <AuthorizedRoute title="Finding Details" permissions={PERMISSIONS.contractorWorkspace}>
        <p className="text-muted-foreground py-8 text-center">
          Loading finding…
        </p>
      </AuthorizedRoute>
    );
  }

  return (
    <AuthorizedRoute
      title={`Finding ${finding.recordNumber}`}
      permissions={PERMISSIONS.contractorWorkspace}
    >
      <div className="flex flex-col gap-6">
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {errorMessage(error, 'The finding could not be loaded.')}
          </p>
        ) : null}

        <div className="border-border flex flex-wrap items-center gap-2 border p-3">
          <OfficialRecordDownloadButton
            findingId={finding.id}
            recordNumber={finding.recordNumber}
          />
          {canRespond ? (
            <Link href={responsePath} className="text-sm underline">
              {finding.status === 'VERIFIED_RETURNED'
                ? 'Revise and resubmit the response'
                : 'Prepare the response'}
            </Link>
          ) : null}

          {canRequestExtension ? (
            <button
              type="button"
              className="text-sm underline"
              onClick={() => setShowExtension(true)}
            >
              Request a target date extension
            </button>
          ) : null}
        </div>

        {showExtension && canRequestExtension ? (
          <ExtensionRequestDialog
            recordNumber={finding.recordNumber}
            currentTarget={formatSiteDateTime(record.targetDateTime)}
            busy={actions.requestExtension.isPending}
            error={mutationError(
              actions.requestExtension,
              'The extension request was not raised.',
            )}
            onCancel={() => setShowExtension(false)}
            onConfirm={async (input) => {
              try {
                await actions.requestExtension.mutateAsync({
                  newTargetDateTime: input.newTargetDateTime,
                  reason: input.reason,
                });
                setShowExtension(false);
              } catch {
                // The mutation holds the message of the failure.
              }
            }}
          />
        ) : null}

        <FindingDetails
          finding={record}
          readOnlyObservation
          renderEvidence={() => (
            <EvidenceManager
              attachments={record.attachments ?? []}
              onUpload={(file) =>
                actions.attachEvidence.mutateAsync({ files: [file] })
              }
              onDownload={handleDownload}
              onSaveAnnotations={(attachmentId, strokes) =>
                actions.saveAnnotations.mutateAsync({ attachmentId, strokes })
              }
            />
          )}
          renderResponses={() => (
            <ResponseRevisions
              revisions={record.responseRevisions ?? []}
              attachments={record.responseAttachments ?? []}
              onDownload={handleDownloadResponse}
            />
          )}
          renderFlowTrace={() => (
            <div className="flex flex-col gap-4">
              <FlowTracePanel finding={record} />
              <TargetHistoryCard entries={record.targetHistory} />
            </div>
          )}
        />
      </div>
    </AuthorizedRoute>
  );
}
