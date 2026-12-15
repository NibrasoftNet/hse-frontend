'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@workspace/ui/components/button';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import { FindingActions } from '@workspace/ui/components/finding/finding-actions';
import { FindingDetails } from '@workspace/ui/components/finding/finding-details';
import { EvidenceManager } from '@workspace/ui/components/finding/evidence-manager';
import { ResponseRevisions } from '@workspace/ui/components/finding/response-revisions';
import { FlowTracePanel } from '@workspace/ui/components/finding/flow-trace-panel';
import { ExtensionDecisionDialog } from '@workspace/ui/components/finding/workflow-dialogs';
import { OfficialRecordDownloadButton } from '@workspace/ui/components/reports/official-record-download-button';
import { formatSiteDateTime } from '@workspace/ui/lib/site-time';
import { toFindingRecord } from '@workspace/hse/finding-adapter';
import { useFinding, useFindingActions } from '@workspace/hse';
import { useAuth } from '@workspace/hse/auth-context';
import { errorMessage, mutationError } from '@workspace/hse/api-errors';
import { getDownloadLink } from '@workspace/hse/files-service';
import type {
  EvidenceAttachment,
  FindingResponseAttachment,
} from '@workspace/hse/finding-types';
import { PERMISSIONS } from '@workspace/hse/permissions';

export default function ClientFindingDetailsPage() {
  const [reviewingExtension, setReviewingExtension] = useState(false);
  const params = useParams<{ clientId: string; id: string }>();
  const id = params.id;
  const { session } = useAuth();
  const { data: finding, isLoading, error } = useFinding(id);
  const actions = useFindingActions(id);

  const record = finding ? toFindingRecord(finding) : undefined;
  const pendingExtension = record?.targetHistory
    ?.filter((entry) => entry.status === 'PENDING')
    .at(-1);
  const isOriginalIssuer = finding?.observerId === session?.user.id;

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

  if (isLoading || !record || !finding) {
    return (
      <AuthorizedRoute title="Finding Details" permissions={PERMISSIONS.clientWorkspace}>
        <p className="text-muted-foreground py-8 text-center">
          Loading finding…
        </p>
      </AuthorizedRoute>
    );
  }

  return (
    <AuthorizedRoute
      title={`Finding ${finding.recordNumber}`}
      permissions={PERMISSIONS.clientWorkspace}
    >
      <div className="flex flex-col gap-6">
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {errorMessage(error, 'The finding could not be loaded.')}
          </p>
        ) : null}

        <FindingActions
          finding={record}
          editHref={`/${params.clientId}/findings/${params.id}/edit`}
        />

        <OfficialRecordDownloadButton
          findingId={finding.id}
          recordNumber={finding.recordNumber}
        />

        {isOriginalIssuer && pendingExtension ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => setReviewingExtension(true)}
          >
            Review extension request {pendingExtension.requestNumber}
          </Button>
        ) : null}

        <FindingDetails
          finding={record}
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
          renderFlowTrace={() => <FlowTracePanel finding={record} />}
        />

        {reviewingExtension && pendingExtension ? (
          <ExtensionDecisionDialog
            recordNumber={record.recordNumber}
            requestNumber={pendingExtension.requestNumber}
            previousTarget={formatSiteDateTime(pendingExtension.oldTargetDateTime)}
            proposedTarget={formatSiteDateTime(pendingExtension.newTargetDateTime)}
            reason={pendingExtension.reason}
            busy={actions.decideExtension.isPending}
            error={mutationError(
              actions.decideExtension,
              'The extension decision could not be recorded.',
            )}
            onCancel={() => setReviewingExtension(false)}
            onConfirm={async (input) => {
              try {
                await actions.decideExtension.mutateAsync({
                  extensionId: pendingExtension.id,
                  approved: input.approved,
                  comment: input.comment,
                });
                setReviewingExtension(false);
              } catch {
                // The mutation exposes its error in the decision dialog.
              }
            }}
          />
        ) : null}
      </div>
    </AuthorizedRoute>
  );
}
