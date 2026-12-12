"use client"

import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { SignaturePad, type SignatureValue } from "./signature-pad"
import { formatSiteDateTime, siteLocalToIso } from "@workspace/ui/lib/site-time"

export type ApprovalAction = "approve" | "return" | "reject"

type DecisionDialogProps = {
  action: ApprovalAction
  recordNumber: string
  busy?: boolean
  error?: string | null
  onCancel: () => void
  onConfirm: (input: {
    signature?: string
    reason?: string
    comment?: string
  }) => Promise<void>
}

/**
 * The Approve, Return, and Reject decision surface.
 *
 * The reason is mandatory for a return and needs at least twenty characters
 * for a rejection. The approval needs an electronic signature.
 */
export function ApprovalDecisionDialog({
  action,
  recordNumber,
  busy,
  error,
  onCancel,
  onConfirm,
}: DecisionDialogProps) {
  const [signature, setSignature] = React.useState<SignatureValue>({
    dataUrl: null,
    typed: "",
  })
  const [reason, setReason] = React.useState("")
  const [comment, setComment] = React.useState("")

  const title =
    action === "approve"
      ? "Approve finding"
      : action === "return"
        ? "Return to initiator"
        : "Reject finding"

  const signatureValue = signature.dataUrl ?? signature.typed.trim()
  const reasonTooShort = action === "reject" && reason.trim().length < 20

  const canConfirm =
    action === "approve"
      ? signatureValue.length > 0
      : action === "return"
        ? reason.trim().length >= 5
        : reason.trim().length >= 20

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {title} — {recordNumber}
        </CardTitle>
        <CardDescription>
          {action === "approve"
            ? "The finding is dispatched to the contractor once the decision is recorded."
            : action === "return"
              ? "The finding returns to its initiator for correction. The record number and the target date stay unchanged."
              : "The finding becomes terminal. A corrected draft can be raised afterwards."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>The decision was not recorded</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {action === "approve" ? (
          <>
            <SignaturePad
              id="approval-signature"
              label="Approver signature"
              value={signature}
              onChange={setSignature}
            />
            <div className="grid gap-2">
              <Label htmlFor="approval-comment">Comment (optional)</Label>
              <Input
                id="approval-comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
              />
            </div>
          </>
        ) : (
          <div className="grid gap-2">
            <Label htmlFor="decision-reason">
              {action === "return"
                ? "Reason for returning the finding"
                : "Reason for rejecting the finding"}
            </Label>
            <Input
              id="decision-reason"
              value={reason}
              aria-invalid={action === "reject" && reasonTooShort}
              onChange={(event) => setReason(event.target.value)}
            />
            {action === "reject" ? (
              <p className="text-xs text-muted-foreground">
                {reason.trim().length}/20 characters. A rejection needs at least
                twenty characters.
              </p>
            ) : null}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={!canConfirm || busy}
            variant={action === "reject" ? "destructive" : "default"}
            onClick={() =>
              void onConfirm(
                action === "approve"
                  ? { signature: signatureValue, comment: comment || undefined }
                  : { reason: reason.trim() }
              )
            }
          >
            {busy ? "Saving…" : `Confirm ${title.toLowerCase()}`}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

type ExtensionRequestProps = {
  recordNumber: string
  /** The target date that stays in place while the request is pending. */
  currentTarget?: string
  busy?: boolean
  error?: string | null
  onCancel: () => void
  onConfirm: (input: {
    newTargetDateTime: string
    reason: string
  }) => Promise<void>
}

/**
 * The surface that raises a target date extension request.
 *
 * The current target stays in place until an approver accepts the request, so
 * the requester only states the date they are asking for and why.
 */
export function ExtensionRequestDialog({
  recordNumber,
  currentTarget,
  busy,
  error,
  onCancel,
  onConfirm,
}: ExtensionRequestProps) {
  const [target, setTarget] = React.useState("")
  const [reason, setReason] = React.useState("")

  const canConfirm = Boolean(target) && reason.trim().length >= 5

  return (
    <Card>
      <CardHeader>
        <CardTitle>Request a target date extension — {recordNumber}</CardTitle>
        <CardDescription>
          The current target date stays in place while the request is pending.
          Only an approved request moves the target.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>The request was not raised</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {currentTarget ? (
          <p className="text-sm">
            <span className="text-muted-foreground">Current target: </span>
            {currentTarget}
          </p>
        ) : null}

        <div className="grid gap-2">
          <Label htmlFor="extension-target">
            Requested target date and time
          </Label>
          <Input
            id="extension-target"
            type="datetime-local"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Qatar local time (Asia/Qatar).
          </p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="extension-reason">
            Justification for the extension (mandatory)
          </Label>
          <Input
            id="extension-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={!canConfirm || busy}
            onClick={() =>
              void onConfirm({
                newTargetDateTime: siteLocalToIso(target),
                reason: reason.trim(),
              })
            }
          >
            {busy ? "Sending…" : "Send extension request"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

type ExtensionDecisionProps = {
  recordNumber: string
  requestNumber?: number
  previousTarget?: string
  proposedTarget?: string
  reason?: string
  busy?: boolean
  error?: string | null
  onCancel: () => void
  onConfirm: (input: { approved: boolean; comment: string }) => Promise<void>
}

/** The Approve or Reject surface for a pending extension request. */
export function ExtensionDecisionDialog({
  recordNumber,
  requestNumber,
  previousTarget,
  proposedTarget,
  reason,
  busy,
  error,
  onCancel,
  onConfirm,
}: ExtensionDecisionProps) {
  const [comment, setComment] = React.useState("")

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Review extension request — {recordNumber}
          {requestNumber ? ` (request ${requestNumber})` : ""}
        </CardTitle>
        <CardDescription>
          Approving the request moves the target date to the proposed value.
          Rejecting it keeps the current target date unchanged.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>The decision was not recorded</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {previousTarget || proposedTarget ? (
          <dl className="text-sm">
            {previousTarget ? (
              <div className="flex gap-2">
                <dt className="text-muted-foreground">Current target:</dt>
                <dd>{previousTarget}</dd>
              </div>
            ) : null}
            {proposedTarget ? (
              <div className="flex gap-2">
                <dt className="text-muted-foreground">Proposed target:</dt>
                <dd>{proposedTarget}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        {reason ? (
          <p className="text-sm">
            <span className="text-muted-foreground">Justification: </span>
            {reason}
          </p>
        ) : null}

        <div className="grid gap-2">
          <Label htmlFor="extension-comment">
            Decision comment (mandatory)
          </Label>
          <Input
            id="extension-comment"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={!comment.trim() || busy}
            onClick={() =>
              void onConfirm({ approved: true, comment: comment.trim() })
            }
          >
            {busy ? "Saving…" : "Approve extension"}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!comment.trim() || busy}
            onClick={() =>
              void onConfirm({ approved: false, comment: comment.trim() })
            }
          >
            Reject extension
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

type ClosureDialogProps = {
  recordNumber: string
  busy?: boolean
  error?: string | null
  onCancel: () => void
  onConfirm: (input: {
    preventiveCompletionTime: string
    comment: string
    signature: string
  }) => Promise<void>
}

/** The verification surface that accepts a response and closes the finding. */
export function ClosureDialog({
  recordNumber,
  busy,
  error,
  onCancel,
  onConfirm,
}: ClosureDialogProps) {
  const [completionTime, setCompletionTime] = React.useState("")
  const [comment, setComment] = React.useState("")
  const [signature, setSignature] = React.useState<SignatureValue>({
    dataUrl: null,
    typed: "",
  })

  const signatureValue = signature.dataUrl ?? signature.typed.trim()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Verify and close — {recordNumber}</CardTitle>
        <CardDescription>
          Accepting the response closes the finding. The closed date and time
          are set by the system.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>The finding was not closed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-2">
          <Label htmlFor="preventive-completion">
            Preventive action completion date and time
          </Label>
          <Input
            id="preventive-completion"
            type="datetime-local"
            value={completionTime}
            onChange={(event) => setCompletionTime(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Qatar local time (Asia/Qatar).
          </p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="closure-comment">Closure comments (mandatory)</Label>
          <Input
            id="closure-comment"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
        </div>

        <SignaturePad
          id="closure-signature"
          label="Closure signature"
          value={signature}
          onChange={setSignature}
        />

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={
              !completionTime || !comment.trim() || !signatureValue || busy
            }
            onClick={() =>
              void onConfirm({
                preventiveCompletionTime: new Date(
                  completionTime
                ).toISOString(),
                comment: comment.trim(),
                signature: signatureValue,
              })
            }
          >
            {busy ? "Closing…" : "Accept and close"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

type ReturnResponseProps = {
  recordNumber: string
  busy?: boolean
  error?: string | null
  onCancel: () => void
  onConfirm: (input: { reason: string }) => Promise<void>
}

/** The surface that returns a submitted response to the contractor. */
export function ReturnResponseDialog({
  recordNumber,
  busy,
  error,
  onCancel,
  onConfirm,
}: ReturnResponseProps) {
  const [reason, setReason] = React.useState("")

  return (
    <Card>
      <CardHeader>
        <CardTitle>Return response to contractor — {recordNumber}</CardTitle>
        <CardDescription>
          The contractor can revise and resubmit the response. The target date
          stays unchanged.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>The response was not returned</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-2">
          <Label htmlFor="verification-comment">
            Verification comments (mandatory)
          </Label>
          <Input
            id="verification-comment"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={!reason.trim() || busy}
            onClick={() => void onConfirm({ reason: reason.trim() })}
          >
            {busy ? "Saving…" : "Confirm return"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

type WithdrawProps = {
  recordNumber: string
  busy?: boolean
  error?: string | null
  onCancel: () => void
  onConfirm: (input: { reason: string }) => Promise<void>
}

/**
 * The surface that withdraws a notified finding.
 *
 * A withdrawal is terminal and the contractor no longer has to answer it, so
 * the Super Approver has to state why before the record is closed.
 */
export function WithdrawDialog({
  recordNumber,
  busy,
  error,
  onCancel,
  onConfirm,
}: WithdrawProps) {
  const [reason, setReason] = React.useState("")

  const canConfirm = reason.trim().length >= 10

  return (
    <Card>
      <CardHeader>
        <CardTitle>Withdraw finding — {recordNumber}</CardTitle>
        <CardDescription>
          The finding becomes terminal and the contractor no longer has to
          respond. The record and its audit trail are retained.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>The finding was not withdrawn</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-2">
          <Label htmlFor="withdraw-reason">
            Reason for withdrawing the finding (mandatory)
          </Label>
          <Input
            id="withdraw-reason"
            value={reason}
            aria-invalid={reason.length > 0 && !canConfirm}
            onChange={(event) => setReason(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {reason.trim().length}/10 characters. A withdrawal needs at least
            ten characters.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="destructive"
            disabled={!canConfirm || busy}
            onClick={() => void onConfirm({ reason: reason.trim() })}
          >
            {busy ? "Withdrawing…" : "Withdraw finding"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

/** An Approver that can become the Super Approver of a finding. */
export type SuperApproverOption = {
  id: string
  name: string
  email?: string
}

type AssignSuperApproverProps = {
  recordNumber: string
  /** The Approvers of the client organization. */
  candidates: SuperApproverOption[]
  /** The Super Approver that currently holds the authority, if any. */
  currentSuperApprover?: SuperApproverOption | null
  busy?: boolean
  error?: string | null
  onCancel: () => void
  onConfirm: (input: {
    superApproverId: string
    comment?: string
  }) => Promise<void>
}

/**
 * The Issuer's form for changing the assigned Super-Approver after Draft.
 */
export function AssignSuperApproverDialog({
  recordNumber,
  candidates,
  currentSuperApprover,
  busy,
  error,
  onCancel,
  onConfirm,
}: AssignSuperApproverProps) {
  const [superApproverId, setSuperApproverId] = React.useState("")
  const [comment, setComment] = React.useState("")

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {currentSuperApprover ? "Change" : "Assign"} the Super-Approver —{" "}
          {recordNumber}
        </CardTitle>
        <CardDescription>
          The Issuer may change this finding's Super-Approver with a reason.
          Only the current assignee may withdraw the finding.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>The authority was not handed over</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {currentSuperApprover ? (
          <p className="text-sm">
            <span className="text-muted-foreground">
              Current super approver:{" "}
            </span>
            {currentSuperApprover.name}
          </p>
        ) : (
          <p className="text-sm">
            <span className="text-muted-foreground">
              Current super approver:{" "}
            </span>
            Only the Initiator of the record
          </p>
        )}

        <div className="grid gap-2">
          <Label htmlFor="super-approver-select">Super approver</Label>
          <Select
            value={superApproverId}
            onValueChange={(value) => setSuperApproverId(value ?? "")}
          >
            <SelectTrigger id="super-approver-select" className="w-full">
              <SelectValue placeholder="Choose the super approver" />
            </SelectTrigger>
            <SelectContent>
              {candidates.map((candidate) => (
                <SelectItem key={candidate.id} value={candidate.id}>
                  {candidate.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="super-approver-comment">
            Reason for reassignment
          </Label>
          <Input
            id="super-approver-comment"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={!superApproverId || !comment.trim() || busy}
            onClick={() =>
              void onConfirm({
                superApproverId,
                comment: comment.trim() || undefined,
              })
            }
          >
            {busy ? "Saving…" : "Assign super approver"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
