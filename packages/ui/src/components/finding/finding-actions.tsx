"use client"

import * as React from "react"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { mutationError } from "@workspace/hse/api-errors"
import { roleHasPermission } from "@workspace/hse/auth-client"
import { useAuth } from "@workspace/hse/auth-context"
import { isTerminalStatus } from "@workspace/hse/finding-status"
import { PERMISSIONS } from "@workspace/hse/permissions"
import { useFindingActions } from "@workspace/hse/use-findings"
import { useSuperApproverCandidates } from "@workspace/hse/users-service"
import {
  ApprovalDecisionDialog,
  AssignSuperApproverDialog,
  ClosureDialog,
  ReturnResponseDialog,
  WithdrawDialog,
} from "./workflow-dialogs"
import type { FindingRecord } from "./types"

type DialogKind =
  | "none"
  | "approve"
  | "return"
  | "reject"
  | "return-response"
  | "close"
  | "withdraw"
  | "assign-super-approver"

type FindingActionsProps = {
  /** The finding the actions belong to. */
  finding: FindingRecord
  /** Client workspace route for editing this finding. */
  editHref?: string
  /** Extra actions of the host application, such as an edit link. */
  children?: React.ReactNode
}

/**
 * The lifecycle actions of a finding.
 *
 * The buttons follow the status of the record and the role of the signed-in
 * member: an approver decides on a finding that waits for approval, an
 * initiator submits a draft or a returned finding, and a Super Approver accepts a
 * response. A member never sees an action its role does not grant.
 */
export function FindingActions({ finding, editHref, children }: FindingActionsProps) {
  const { role, session } = useAuth()
  const actions = useFindingActions(finding.id)
  const [dialog, setDialog] = React.useState<DialogKind>("none")

  const status = finding.status
  const terminal = isTerminalStatus(status)

  // An assigned Super Approver may take the closure even when its role does
  // not carry the verify capability; the explicit assignment is the
  // authority.
  const currentUserId = session?.user?.id
  const isIssuer = Boolean(currentUserId) && finding.observerId === currentUserId
  const isAssignedSuperApprover =
    Boolean(currentUserId) && finding.superApproverId === currentUserId

  const canSubmit =
    (status === "DRAFT" || status === "RETURNED") &&
    isIssuer &&
    roleHasPermission(role, PERMISSIONS.submitFinding)
  const canEditFinding =
    (status === "DRAFT" || status === "RETURNED") &&
    isIssuer &&
    Boolean(editHref)
  const canApprove =
    status === "SUBMITTED" &&
    finding.observerId !== currentUserId &&
    roleHasPermission(role, PERMISSIONS.approveFinding)
  const canVerify =
    status === "RESPONSE_SUBMITTED" &&
    (isIssuer ||
      roleHasPermission(role, PERMISSIONS.verifyFinding) ||
      isAssignedSuperApprover)
  // The Super Approver can withdraw the finding next to the approve and
  // return actions. A withdrawal is terminal, so a closed record offers none.
  const canWithdraw = !terminal && isAssignedSuperApprover
  const canReassignSuperApprover =
    !terminal &&
    status !== "DRAFT" &&
    status !== "RETURNED" &&
    finding.observerId === currentUserId
  const candidates = useSuperApproverCandidates(canReassignSuperApprover)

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

  if (!canSubmit && !canEditFinding && !canApprove && !canVerify && !canWithdraw && !children) {
    return null
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 border border-border p-3">
        {canSubmit ? (
          <Button
            size="sm"
            disabled={actions.submit.isPending}
            onClick={() => void run(() => actions.submit.mutateAsync({}))}
          >
            Submit for approval
          </Button>
        ) : null}

        {canEditFinding ? (
          <Button
            size="sm"
            variant="outline"
            nativeButton={false}
            render={<Link href={editHref!} />}
          >
            Edit finding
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

        {canVerify ? (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDialog("return-response")}
            >
              Return response to contractor
            </Button>
            <Button size="sm" onClick={() => setDialog("close")}>
              Verify and close
            </Button>
          </>
        ) : null}

        {canWithdraw ? (
          <Button
            size="sm"
            variant="destructive"
            disabled={actions.withdraw.isPending}
            onClick={() => setDialog("withdraw")}
          >
            Withdraw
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

        {children}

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

      {dialog === "assign-super-approver" ? (
        <AssignSuperApproverDialog
          recordNumber={finding.recordNumber}
          candidates={(candidates.data ?? []).map((member) => ({
            id: member.id,
            name: member.name,
            email: member.email,
          }))}
          currentSuperApprover={
            finding.superApprover
              ? {
                  id: finding.superApprover.id ?? finding.superApproverId ?? "",
                  name:
                    finding.superApprover.name ??
                    finding.superApproverId ??
                    "",
                  email: finding.superApprover.email,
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
    </div>
  )
}
