"use client"

import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { Wizard, type WizardStep } from "@workspace/ui/components/wizard"
import { RichTextEditor } from "./rich-text-editor"
import { SignaturePad, type SignatureValue } from "./signature-pad"
import {
  ResponseEvidencePicker,
  type EvidencePurpose,
  type PendingEvidenceFile,
} from "./evidence-manager"
import { isoToSiteLocal, siteLocalToIso } from "@workspace/ui/lib/site-time"
import type { EvidenceAttachment } from "./types"

export type ContractorResponseValues = {
  correctiveAction: string
  preventiveAction: string
  completionTime: string
  supervisorSignature: string
  comment?: string
}

type ContractorResponseFormProps = {
  recordNumber: string
  /** The original observation fields cannot be changed by the contractor. */
  investigationRequired: boolean
  /** The evidence already stored on the response. */
  attachments: EvidenceAttachment[]
  initialValues?: Partial<ContractorResponseValues>
  busy?: boolean
  error?: string | null
  onCancel: () => void
  /**
   * Opens the signed download link for an evidence file that is already
   * stored. Without it the stored evidence cannot be opened.
   */
  onDownload?: (attachment: EvidenceAttachment) => Promise<void>
  /**
   * Called with the collected values, the general evidence, and the
   * investigation report. The report is a separate file so that general
   * evidence can never satisfy the investigation gate.
   */
  onSubmit: (
    values: ContractorResponseValues,
    evidenceFiles: File[],
    investigationReport: File | null,
  ) => Promise<void>
}

const STEPS: WizardStep[] = [
  {
    id: "corrective",
    title: "Corrective action",
    description: "What was fixed",
  },
  {
    id: "preventive",
    title: "Preventive action",
    description: "How it stays fixed",
  },
  {
    id: "evidence",
    title: "Evidence",
    description: "Proof and report",
  },
  {
    id: "review",
    title: "Signature and review",
    description: "Sign and submit",
  },
]

function stripHtml(html: string): string {
  if (!html) return ""
  if (typeof window === "undefined") return html.replace(/<[^>]*>/g, " ")
  const element = document.createElement("div")
  element.innerHTML = html
  return element.textContent ?? ""
}

/**
 * The contractor response form.
 *
 * The response never changes the original finding fields. When the finding
 * requires an investigation, the form keeps the submission blocked until an
 * investigation report is attached. The fields are grouped into steps so a
 * long response is entered one part at a time.
 */
export function ContractorResponseForm({
  recordNumber,
  investigationRequired,
  attachments,
  initialValues,
  busy,
  error,
  onCancel,
  onDownload,
  onSubmit,
}: ContractorResponseFormProps) {
  const [correctiveAction, setCorrectiveAction] = React.useState(
    initialValues?.correctiveAction ?? "",
  )
  const [preventiveAction, setPreventiveAction] = React.useState(
    initialValues?.preventiveAction ?? "",
  )
  const [completionTime, setCompletionTime] = React.useState(
    isoToSiteLocal(initialValues?.completionTime),
  )
  const [signature, setSignature] = React.useState<SignatureValue>({
    dataUrl: null,
    typed: initialValues?.supervisorSignature ?? "",
  })
  const [comment, setComment] = React.useState(initialValues?.comment ?? "")
  const [pendingFiles, setPendingFiles] = React.useState<PendingEvidenceFile[]>(
    [],
  )
  const [validation, setValidation] = React.useState<string[]>([])
  const [currentStep, setCurrentStep] = React.useState(0)
  const [confirmingCancel, setConfirmingCancel] = React.useState(false)

  const signatureValue = signature.dataUrl ?? signature.typed.trim()

  const reportFiles = pendingFiles.filter(
    (entry) => entry.purpose === "INVESTIGATION_REPORT",
  )

  const lastStep = STEPS.length - 1

  const handleSelect = (files: File[], purpose: EvidencePurpose) => {
    setPendingFiles((current) => {
      const kept = current.filter((entry) => entry.purpose !== purpose)
      return [
        ...kept,
        ...files.map((file) => ({ file, purpose })),
      ]
    })
  }

  const handleRemove = (file: File, purpose: EvidencePurpose) => {
    setPendingFiles((current) =>
      current.filter(
        (entry) => !(entry.file === file && entry.purpose === purpose),
      ),
    )
  }

  const stepProblems = (step: number): string[] => {
    const problems: string[] = []

    if (step === 0) {
      if (!stripHtml(correctiveAction).trim())
        problems.push("Describe the corrective action taken.")
      if (!completionTime)
        problems.push(
          "Enter the date and time the corrective action was completed.",
        )
    }

    if (step === 1 && !stripHtml(preventiveAction).trim())
      problems.push("Describe the preventive action planned.")

    if (step === 2 && investigationRequired && reportFiles.length === 0)
      problems.push(
        "Attach the investigation report before submitting the response.",
      )

    if (step === 3 && !signatureValue)
      problems.push("Capture the supervisor signature.")

    return problems
  }

  const showProblems = (problems: string[]) => {
    setValidation(problems)
    return problems.length === 0
  }

  const goToStep = (step: number) => {
    if (step < 0 || step > lastStep || step > currentStep) return
    setCurrentStep(step)
    setValidation([])
  }

  const goNext = () => {
    if (currentStep >= lastStep) return
    if (!showProblems(stepProblems(currentStep))) return
    setCurrentStep((step) => Math.min(step + 1, lastStep))
  }

  const goBack = () => {
    setValidation([])
    setCurrentStep((step) => Math.max(step - 1, 0))
  }

  // Leaving from the last step discards a completed response, so the member
  // has to confirm it. The earlier steps have little to lose and close
  // directly.
  const requestCancel = () => {
    if (currentStep === lastStep) {
      setConfirmingCancel(true)
      return
    }
    onCancel()
  }

  const handleSubmit = async () => {
    const problems = STEPS.flatMap((_, index) => stepProblems(index))
    setValidation(problems)
    if (problems.length > 0) {
      const firstInvalid = STEPS.findIndex(
        (_, index) => stepProblems(index).length > 0,
      )
      if (firstInvalid >= 0) setCurrentStep(firstInvalid)
      return
    }

    await onSubmit(
      {
        correctiveAction,
        preventiveAction,
        completionTime: siteLocalToIso(completionTime),
        supervisorSignature: signatureValue,
        comment: comment || undefined,
      },
      pendingFiles
        .filter((entry) => entry.purpose === "RESPONSE_EVIDENCE")
        .map((entry) => entry.file),
      reportFiles[0]?.file ?? null,
    )
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        if (currentStep < lastStep) {
          goNext()
          return
        }
        void handleSubmit()
      }}
      noValidate
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>The response was not submitted</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {validation.length > 0 ? (
        <Alert variant="destructive">
          <AlertTitle>The response is incomplete</AlertTitle>
          <AlertDescription>
            <ul className="ml-4 list-disc">
              {validation.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}

      {investigationRequired ? (
        <Alert>
          <AlertTitle>An investigation report is required</AlertTitle>
          <AlertDescription>
            This finding was raised with <strong>Investigation Required: Yes</strong>.
            The response cannot be submitted for verification until an
            investigation report is attached.
          </AlertDescription>
        </Alert>
      ) : null}

      <Wizard
        steps={STEPS}
        current={currentStep}
        onStepChange={goToStep}
        invalidSteps={
          validation.length > 0
            ? STEPS.map((_, index) =>
                stepProblems(index).length > 0 ? index : -1,
              ).filter((index) => index >= 0)
            : []
        }
      >
        {currentStep === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle as="h2">Corrective action — {recordNumber}</CardTitle>
              <CardDescription>
                What was done to correct the condition. The original
                observation stays read-only.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <RichTextEditor
                id="corrective-action"
                label="Corrective action taken"
                required
                value={correctiveAction}
                onChange={setCorrectiveAction}
                rows={5}
              />

              <div className="grid gap-2">
                <Label htmlFor="completion-time">
                  Completion date and time
                </Label>
                <Input
                  id="completion-time"
                  type="datetime-local"
                  value={completionTime}
                  onChange={(event) => setCompletionTime(event.target.value)}
                />
                <p className="text-muted-foreground text-xs">
                  Qatar local time (Asia/Qatar).
                </p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {currentStep === 1 ? (
          <Card>
            <CardHeader>
              <CardTitle as="h2">Preventive action</CardTitle>
              <CardDescription>
                What will keep the condition from coming back.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <RichTextEditor
                id="preventive-action"
                label="Preventive action planned"
                required
                value={preventiveAction}
                onChange={setPreventiveAction}
                rows={5}
              />

              <div className="grid gap-2">
                <Label htmlFor="response-comment">Remarks (optional)</Label>
                <Input
                  id="response-comment"
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        ) : null}

        {currentStep === 2 ? (
          <Card>
            <CardHeader>
              <CardTitle as="h2">Evidence and investigation report</CardTitle>
              <CardDescription>
                Photographs and documents that prove the corrective action.
                General evidence does not satisfy the investigation report
                requirement.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponseEvidencePicker
                attachments={attachments}
                pendingFiles={pendingFiles}
                onSelect={handleSelect}
                onRemove={handleRemove}
                onDownload={
                  onDownload ??
                  (async () => {
                    throw new Error("The file could not be downloaded.")
                  })
                }
                investigationRequired={investigationRequired}
                disabled={busy}
              />
            </CardContent>
          </Card>
        ) : null}

        {currentStep === 3 ? (
          <Card>
            <CardHeader>
              <CardTitle as="h2">Signature and review</CardTitle>
              <CardDescription>
                Sign the response and check the actions before submitting it
                for verification.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <SignaturePad
                id="supervisor-signature"
                label="Supervisor signature"
                value={signature}
                onChange={setSignature}
              />

              <dl className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    Corrective action
                  </dt>
                  <dd className="text-sm">
                    {stripHtml(correctiveAction) || "Not provided"}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    Preventive action
                  </dt>
                  <dd className="text-sm">
                    {stripHtml(preventiveAction) || "Not provided"}
                  </dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    Completion date and time
                  </dt>
                  <dd className="text-sm">
                    {completionTime || "Not provided"}
                  </dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    Evidence
                  </dt>
                  <dd className="text-sm">
                    {pendingFiles.filter(
                      (entry) => entry.purpose === "RESPONSE_EVIDENCE",
                    ).length +
                      attachments.length}{" "}
                    file(s)
                    {investigationRequired
                      ? reportFiles.length > 0
                        ? ", investigation report attached"
                        : ", investigation report missing"
                      : ""}
                  </dd>
                </div>
                {comment ? (
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                      Remarks
                    </dt>
                    <dd className="text-sm">{comment}</dd>
                  </div>
                ) : null}
              </dl>
            </CardContent>
          </Card>
        ) : null}
      </Wizard>

      <div className="flex flex-wrap items-center gap-2">
        {currentStep > 0 ? (
          <Button type="button" variant="outline" disabled={busy} onClick={goBack}>
            Back
          </Button>
        ) : null}

        {currentStep < lastStep ? (
          <Button type="button" disabled={busy} onClick={goNext}>
            Next
          </Button>
        ) : (
          <Button type="submit" disabled={busy}>
            {busy ? "Submitting…" : "Submit response for verification"}
          </Button>
        )}

        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={requestCancel}
        >
          Cancel
        </Button>
      </div>

      <AlertDialog
        open={confirmingCancel}
        onOpenChange={(open) => setConfirmingCancel(open)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this response?</AlertDialogTitle>
            <AlertDialogDescription>
              You have completed the last step. If you leave now, the response
              will not be submitted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel type="button">Keep editing</AlertDialogCancel>
            <AlertDialogAction
              type="button"
              variant="destructive"
              onClick={() => {
                setConfirmingCancel(false)
                onCancel()
              }}
            >
              Discard and leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  )
}
