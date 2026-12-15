"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import { AuthorizedRoute } from "@workspace/ui/components/authorized-route"
import { FindingDetails } from "@workspace/ui/components/finding/finding-details"
import { EvidenceManager } from "@workspace/ui/components/finding/evidence-manager"
import { ResponseRevisions } from "@workspace/ui/components/finding/response-revisions"
import { FlowTracePanel } from "@workspace/ui/components/finding/flow-trace-panel"
import { TargetHistoryCard } from "@workspace/ui/components/finding/target-history"
import { OfficialRecordDownloadButton } from "@workspace/ui/components/reports/official-record-download-button"
import {
  ApprovalDecisionDialog,
  AssignSuperApproverDialog,
  ClosureDialog,
  ExtensionRequestDialog,
  ReturnResponseDialog,
  WithdrawDialog,
} from "@workspace/ui/components/finding/workflow-dialogs"
import type {
  EvidenceAttachment,
  FindingResponseAttachment,
} from "@workspace/ui/components/finding/types"
import { useFinding, useFindingActions } from "@workspace/hse"
import { errorMessage, mutationError } from "@workspace/hse/api-errors"
import { useAuth } from "@workspace/hse/auth-context"
import { toFindingRecord } from "@workspace/hse/finding-adapter"
import { getDownloadLink } from "@workspace/hse/files-service"
import { isTerminalStatus } from "@workspace/hse/finding-status"
import { useSuperApproverCandidates } from "@workspace/hse/users-service"
import { formatSiteDateTime } from "@workspace/ui/lib/site-time"
import { PERMISSIONS } from "@workspace/hse/permissions"

type DialogKind =
  | "none"
  | "approve"
  | "return"
  | "reject"
  | "close"
  | "return-response"
  | "withdraw"
  | "extension"
  | "assign-super-approver"

export default function FindingDetailsPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const { data: finding, isLoading, error: loadError } = useFinding(id)
  const actions = useFindingActions(id)
  const { session } = useAuth()
  const [dialog, setDialog] = useState<DialogKind>("none")
  const [comment, setComment] = useState("")

  const record = useMemo(
    () => (finding ? toFindingRecord(finding) : undefined),
    [finding]
  )

  const status = finding?.status
  const terminal = isTerminalStatus(status)

  const canApprove =
    status === "SUBMITTED" && finding?.observerId !== session?.user?.id
  const canClose = status === "RESPONSE_SUBMITTED"
  const canReturnResponse = status === "RESPONSE_SUBMITTED"
  const isIssuer = finding?.observerId === session?.user?.id
  const canSubmit = (status === "DRAFT" || status === "RETURNED") && isIssuer
  const canEditDraft = status === "DRAFT" && isIssuer
  const canRequestExtension =
    status === "AWAITING_RESPONSE" || status === "VERIFIED_RETURNED"
  const canReassignSuperApprover =
    !terminal &&
    status !== "DRAFT" &&
    status !== "RETURNED" &&
    finding?.observerId === session?.user?.id
  const candidates = useSuperApproverCandidates(canReassignSuperApprover)
  // Withdrawal belongs exclusively to the currently assigned Super-Approver.
  const canWithdraw =
    !terminal && finding?.superApproverId === session?.user?.id

  // The message of a failure is read from the state of the mutation of the
  // action, so the screen never keeps a copy of the error of a request.
  const run = async (action: () => Promise<unknown>) => {
    try {
      await action()
      setDialog("none")
    } catch {
      // The mutation holds the message of the failure.
    }
  }

  const handleDownload = async (attachment: EvidenceAttachment) => {
    const { url } = await getDownloadLink(attachment.fileId)
    window.open(url, "_blank", "noopener,noreferrer")
  }

  const handleDownloadResponse = async (
    attachment: FindingResponseAttachment
  ) => {
    const { url } = await getDownloadLink(attachment.fileId)
    window.open(url, "_blank", "noopener,noreferrer")
  }

  if (isLoading || !record || !finding) {
    return (
      <AuthorizedRoute
        title="Finding Details"
        permissions={PERMISSIONS.clientWorkspace}
      >
        <p className="py-8 text-center text-muted-foreground">
          Loading finding…
        </p>
      </AuthorizedRoute>
    )
  }

  return (
    <AuthorizedRoute
      title={`Finding ${finding.recordNumber}`}
      permissions={PERMISSIONS.clientWorkspace}
    >
      <div className="flex flex-col gap-6">
        {loadError ? (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage(loadError, "The finding could not be loaded.")}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 border border-border p-3">
          <OfficialRecordDownloadButton
            findingId={finding.id}
            recordNumber={finding.recordNumber}
          />
          {canSubmit ? (
            <Button
              size="sm"
              onClick={() => void run(() => actions.submit.mutateAsync({}))}
              disabled={actions.submit.isPending}
            >
              Submit for approval
            </Button>
          ) : null}

          {canReassignSuperApprover ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDialog("assign-super-approver")}
            >
              Change Super-Approver
            </Button>
          ) : null}

          {canApprove ? (
            <>
              <Button size="sm" onClick={() => setDialog("approve")}>
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDialog("return")}
              >
                Return to initiator
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setDialog("reject")}
              >
                Reject
              </Button>
            </>
          ) : null}

          {canWithdraw ? (
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setDialog("withdraw")}
            >
              Withdraw
            </Button>
          ) : null}

          {canReturnResponse ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDialog("return-response")}
            >
              Return response to contractor
            </Button>
          ) : null}

          {canClose ? (
            <Button size="sm" onClick={() => setDialog("close")}>
              Verify and close
            </Button>
          ) : null}

          {canRequestExtension ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDialog("extension")}
            >
              Request target extension
            </Button>
          ) : null}

          {canEditDraft ? (
            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={<Link href={`/dashboard/findings/${id}/edit`} />}
            >
              Edit finding
            </Button>
          ) : null}

          {terminal ? (
            <p className="text-sm text-muted-foreground">
              This finding is in a terminal state; no further lifecycle actions
              are available.
            </p>
          ) : null}
        </div>

        {dialog === "approve" ? (
          <ApprovalDecisionDialog
            action="approve"
            recordNumber={finding.recordNumber}
            busy={actions.approve.isPending}
            error={mutationError(
              actions.approve,
              "The finding could not be approved."
            )}
            onCancel={() => setDialog("none")}
            onConfirm={async (input) => {
              await run(() =>
                actions.approve.mutateAsync({
                  signature: input.signature ?? "",
                  comment: input.comment,
                })
              )
            }}
          />
        ) : null}

        {dialog === "return" ? (
          <ApprovalDecisionDialog
            action="return"
            recordNumber={finding.recordNumber}
            busy={actions.returnToInitiator.isPending}
            error={mutationError(
              actions.returnToInitiator,
              "The finding could not be returned."
            )}
            onCancel={() => setDialog("none")}
            onConfirm={async (input) => {
              await run(() =>
                actions.returnToInitiator.mutateAsync({
                  reason: input.reason ?? "",
                })
              )
            }}
          />
        ) : null}

        {dialog === "reject" ? (
          <ApprovalDecisionDialog
            action="reject"
            recordNumber={finding.recordNumber}
            busy={actions.reject.isPending}
            error={mutationError(
              actions.reject,
              "The finding could not be rejected."
            )}
            onCancel={() => setDialog("none")}
            onConfirm={async (input) => {
              await run(() =>
                actions.reject.mutateAsync({ reason: input.reason ?? "" })
              )
            }}
          />
        ) : null}

        {dialog === "return-response" ? (
          <ReturnResponseDialog
            recordNumber={finding.recordNumber}
            busy={actions.returnToContractor.isPending}
            error={mutationError(
              actions.returnToContractor,
              "The response could not be returned."
            )}
            onCancel={() => setDialog("none")}
            onConfirm={async (input) => {
              await run(() =>
                actions.returnToContractor.mutateAsync({ reason: input.reason })
              )
            }}
          />
        ) : null}

        {dialog === "withdraw" ? (
          <WithdrawDialog
            recordNumber={finding.recordNumber}
            busy={actions.withdraw.isPending}
            error={mutationError(
              actions.withdraw,
              "The finding could not be withdrawn."
            )}
            onCancel={() => setDialog("none")}
            onConfirm={async (input) => {
              await run(() =>
                actions.withdraw.mutateAsync({ reason: input.reason })
              )
            }}
          />
        ) : null}

        {dialog === "close" ? (
          <ClosureDialog
            recordNumber={finding.recordNumber}
            busy={actions.close.isPending}
            error={mutationError(
              actions.close,
              "The finding could not be closed."
            )}
            onCancel={() => setDialog("none")}
            onConfirm={async (input) => {
              await run(() =>
                actions.close.mutateAsync({
                  preventiveCompletionTime: input.preventiveCompletionTime,
                  comment: input.comment,
                  verifierSignature: input.signature,
                })
              )
            }}
          />
        ) : null}

        {dialog === "extension" ? (
          <ExtensionRequestDialog
            recordNumber={finding.recordNumber}
            currentTarget={formatSiteDateTime(record.targetDateTime)}
            busy={actions.requestExtension.isPending}
            error={mutationError(
              actions.requestExtension,
              "The extension could not be requested."
            )}
            onCancel={() => setDialog("none")}
            onConfirm={async (input) => {
              await run(() =>
                actions.requestExtension.mutateAsync({
                  newTargetDateTime: input.newTargetDateTime,
                  reason: input.reason,
                })
              )
            }}
          />
        ) : null}

        {dialog === "assign-super-approver" ? (
          <AssignSuperApproverDialog
            recordNumber={finding.recordNumber}
            candidates={(candidates.data ?? []).filter(
              (member) => member.id !== session?.user?.id,
            ).map((member) => ({
              id: member.id,
              name: member.name,
              email: member.email,
            }))}
            currentSuperApprover={
              record.superApprover
                ? {
                    id:
                      record.superApprover.id ??
                      record.superApproverId ??
                      "",
                    name:
                      record.superApprover.name ??
                      record.superApproverId ??
                      "",
                    email: record.superApprover.email,
                  }
                : null
            }
            busy={actions.assignSuperApprover.isPending}
            error={mutationError(
              actions.assignSuperApprover,
              "The Super-Approver could not be reassigned."
            )}
            onCancel={() => setDialog("none")}
            onConfirm={async (input) => {
              await run(() =>
                actions.assignSuperApprover.mutateAsync({
                  superApproverId: input.superApproverId,
                  comment: input.comment,
                })
              )
            }}
          />
        ) : null}

        <FindingDetails
          finding={record}
          comment={comment}
          onCommentChange={setComment}
          commentBusy={actions.addComment.isPending}
          commentError={mutationError(
            actions.addComment,
            "The comment could not be added."
          )}
          onAddComment={() =>
            void run(async () => {
              await actions.addComment.mutateAsync({ comment })
              setComment("")
            })
          }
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
  )
}
