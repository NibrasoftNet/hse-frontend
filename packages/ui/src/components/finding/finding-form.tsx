"use client"

import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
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
import { FileDropZone, FileType } from "@workspace/ui/components/file-drop-zone"
import { RichTextEditor } from "./rich-text-editor"
import {
  isoToSiteDate,
  isoToSiteLocal,
  siteDateToEndOfDayIso,
  siteLocalToIso,
} from "@workspace/ui/lib/site-time"
import type { FindingFormOptions, FindingFormValues } from "./types"

const EMPTY_VALUES: FindingFormValues = {
  classification: "EXTERNAL",
  assignmentMode: "DIRECT_CONTRACTOR",
  projectId: "",
  findingDateTime: "",
  areaId: "",
  areaSelectionTouched: false,
  place: "",
  contractorId: "",
  supervisorAvailable: "",
  safetyOfficerAvailable: "",
  investigationRequired: false,
  targetDateTime: "",
  findingType: "",
  categoryId: "",
  subcategoryId: "",
  potentialConsequence: "",
  consequenceExplanation: "",
  activity: "",
  description: "",
  immediateRectification: "",
  projectPhase: "",
  superApproverId: "",
  superApproverReason: "",
  environmentalCategoryId: "",
}

const STEPS: WizardStep[] = [
  {
    id: "general",
    title: "General information",
    description: "Who, where and when",
  },
  {
    id: "observation",
    title: "Observation details",
    description: "What was observed",
  },
  {
    id: "evidence",
    title: "Evidence",
    description: "Photos and documents",
  },
  {
    id: "review",
    title: "Review",
    description: "Check and submit",
  },
]

/** The fields each step owns, used to place a validation message. */
const STEP_FIELDS: Array<Array<keyof FindingFormValues>> = [
  [
    "projectId",
    "findingDateTime",
    "areaId",
    "place",
    "contractorId",
    "supervisorAvailable",
    "safetyOfficerAvailable",
    "targetDateTime",
    "superApproverId",
  ],
  [
    "findingType",
    "categoryId",
    "potentialConsequence",
    "activity",
    "description",
    "projectPhase",
  ],
  [],
  [],
]

type FindingFormProps = {
  options: FindingFormOptions
  initialValues?: Partial<FindingFormValues>
  /** `create` renders the empty form, `edit` loads a stored draft. */
  mode?: "create" | "edit"
  requireSuperApproverReason?: boolean
  busy?: boolean
  error?: string | null
  /** Called with the collected values and the files chosen in the form. */
  onSubmit: (
    values: FindingFormValues,
    files: File[],
    asDraft: boolean
  ) => Promise<void>
  onCancel: () => void
  /** Shown when the record changed while the user was editing it. */
  staleVersion?: boolean
  onRefresh?: () => void
  readOnly?: boolean
}

type FieldErrors = Partial<Record<keyof FindingFormValues, string>>

function toSelectItems(options: Array<{ id: string; name: string }>) {
  return options.map(({ id, name }) => ({ value: id, label: name }))
}

/**
 * Validates the values before they are sent to the API.
 *
 * A draft still needs the fields the record schema requires, but the
 * contractor fields are only mandatory once the finding is submitted.
 */
function buildFieldErrors(
  values: FindingFormValues,
  forDraft: boolean
): FieldErrors {
  const errors: FieldErrors = {}

  if (!values.projectId) errors.projectId = "Select the project."
  if (!values.findingDateTime)
    errors.findingDateTime = "Enter the date and time of the finding."
  if (!values.areaId) errors.areaId = "Select the area."
  if (!values.areaId && !values.place.trim()) errors.place = "Select the area."
  if (!values.targetDateTime)
    errors.targetDateTime = "Select the target date."
  if (!values.findingType) errors.findingType = "Select the finding type."
  if (!values.categoryId) errors.categoryId = "Select the main category."
  if (!values.potentialConsequence)
    errors.potentialConsequence = "Select the potential consequence."
  if (!values.activity.trim()) errors.activity = "Describe the activity."
  if (!stripHtml(values.description).trim())
    errors.description = "Describe the finding."
  if (!values.projectPhase) errors.projectPhase = "Select the project phase."
  if (!forDraft && !values.superApproverId)
    errors.superApproverId = "Assign a Super-Approver before submitting."

  if (!forDraft && values.classification === "EXTERNAL") {
    if (!values.contractorId)
      errors.contractorId = "Select the contractor for this external finding."
    if (!values.supervisorAvailable)
      errors.supervisorAvailable = "State whether the supervisor was available."
    if (!values.safetyOfficerAvailable)
      errors.safetyOfficerAvailable =
        "State whether the safety officer was available."
  }

  return errors
}

function stripHtml(html: string): string {
  if (!html) return ""
  if (typeof window === "undefined") return html.replace(/<[^>]*>/g, " ")
  const element = document.createElement("div")
  element.innerHTML = html
  return element.textContent ?? ""
}

function ReviewItem({
  label,
  value,
}: {
  label: string
  value?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="text-sm">
        {value ? (
          value
        ) : (
          <span className="text-muted-foreground">Not provided</span>
        )}
      </dd>
    </div>
  )
}

/**
 * The sectioned Raise New Finding form.
 *
 * The form follows the record structure of the platform: general information,
 * observation details, and the evidence that travels with the submission.
 * Conditional fields are hidden rather than disabled, and their values are
 * cleared so a hidden value can never reach the API.
 */
export function FindingForm({
  options,
  mode = "create",
  requireSuperApproverReason = false,
  initialValues,
  busy,
  error,
  onSubmit,
  onCancel,
  staleVersion,
  onRefresh,
  readOnly,
}: FindingFormProps) {
  const [values, setValues] = React.useState<FindingFormValues>({
    ...EMPTY_VALUES,
    ...initialValues,
  })
  const [files, setFiles] = React.useState<File[]>([])
  const [errors, setErrors] = React.useState<FieldErrors>({})
  const [showSummary, setShowSummary] = React.useState(false)
  const [currentStep, setCurrentStep] = React.useState(0)
  const [confirmingCancel, setConfirmingCancel] = React.useState(false)

  const set = <K extends keyof FindingFormValues>(
    key: K,
    value: FindingFormValues[K]
  ) => setValues((current) => ({ ...current, [key]: value }))

  const isInternal = values.classification === "INTERNAL"

  // Switching to an internal finding removes the contractor-only fields so
  // their values can never be submitted.
  const changeClassification = (next: "EXTERNAL" | "INTERNAL") => {
    setValues((current) => {
      if (next === "INTERNAL") {
        return {
          ...current,
          classification: next,
          contractorId: "",
          supervisorAvailable: "",
          safetyOfficerAvailable: "",
        }
      }
      return { ...current, classification: next }
    })
  }

  // The environmental category only applies to environmental findings.
  const selectedCategory = options.categories.find(
    (category) => category.id === values.categoryId
  )
  const isEnvironmental = selectedCategory?.type === "environmental"

  React.useEffect(() => {
    if (!isEnvironmental && values.environmentalCategoryId) {
      setValues((current) => ({ ...current, environmentalCategoryId: "" }))
    }
  }, [isEnvironmental, values.environmentalCategoryId])

  const mainCategories = options.categories.filter(
    (category) => !category.parentId
  )
  const subcategories = options.categories.filter(
    (category) =>
      Boolean(category.parentId) && category.parentId === values.categoryId
  )
  const environmentalCategories = options.categories.filter(
    (category) => category.type === "environmental"
  )

  const areaById = new Map(options.areas.map((area) => [area.id, area]))
  const selectedAreaPath: typeof options.areas = []
  let selectedArea = areaById.get(values.areaId)
  while (selectedArea && selectedAreaPath.length < 3) {
    selectedAreaPath.unshift(selectedArea)
    selectedArea = selectedArea.parentId
      ? areaById.get(selectedArea.parentId)
      : undefined
  }
  const areaRoots = options.areas.filter((area) => !area.parentId)
  const areaChildren = (parentId?: string) =>
    options.areas.filter((area) => area.parentId === parentId)
  const selectedRootId = selectedAreaPath[0]?.id ?? ""
  const selectedSubAreaId = selectedAreaPath[1]?.id ?? ""
  const selectedSubSubAreaId = selectedAreaPath[2]?.id ?? ""
  const derivedPlace = selectedAreaPath.map((area) => area.name).join(" / ")
  const displayedPlace = derivedPlace || values.place

  const lastStep = STEPS.length - 1

  // Only the errors of the step that is open are reported, so the member
  // fixes one group of fields before moving on.
  const validateStep = (step: number): boolean => {
    const allErrors = buildFieldErrors(values, false)
    const nextErrors: FieldErrors = {}
    for (const field of STEP_FIELDS[step] ?? []) {
      if (allErrors[field]) nextErrors[field] = allErrors[field]
    }
    setErrors(nextErrors)
    setShowSummary(Object.keys(nextErrors).length > 0)
    return Object.keys(nextErrors).length === 0
  }

  const goToStep = (step: number) => {
    if (step < 0 || step > lastStep || step > currentStep) return
    setCurrentStep(step)
    setShowSummary(false)
  }

  const goNext = () => {
    if (currentStep >= lastStep || !validateStep(currentStep)) return
    setCurrentStep((step) => Math.min(step + 1, lastStep))
  }

  const goBack = () => {
    setShowSummary(false)
    setCurrentStep((step) => Math.max(step - 1, 0))
  }

  // Leaving from the last step discards a completed form, so the member has
  // to confirm it. The earlier steps have little to lose and close directly.
  const requestCancel = () => {
    if (currentStep === lastStep) {
      setConfirmingCancel(true)
      return
    }
    onCancel()
  }

  const handleSubmit = async (asDraft: boolean) => {
    const nextErrors = buildFieldErrors(values, asDraft)
    if (
      mode === "edit" &&
      requireSuperApproverReason &&
      values.superApproverId &&
      values.superApproverId !== initialValues?.superApproverId &&
      !values.superApproverReason?.trim()
    ) {
      nextErrors.superApproverReason =
        "A reason is required to reassign the Super-Approver."
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      // Open the first step that carries an error, so the member lands on the
      // field that blocks the submission.
      const firstInvalid = STEP_FIELDS.findIndex((fields) =>
        fields.some((field) => Boolean(nextErrors[field]))
      )
      if (firstInvalid >= 0) setCurrentStep(firstInvalid)
      setShowSummary(true)
      return
    }
    setShowSummary(false)
    await onSubmit(values, files, asDraft)
  }

  const errorEntries = Object.entries(errors) as Array<
    [keyof FindingFormValues, string]
  >

  const invalidSteps = STEP_FIELDS.map((fields, index) =>
    fields.some((field) => Boolean(errors[field])) ? index : -1
  ).filter((index) => index >= 0)

  const projectName = options.projects.find(
    (project) => project.id === values.projectId
  )?.name
  const areaName = options.areas.find((area) => area.id === values.areaId)?.name
  const contractorName = options.contractors.find(
    (contractor) => contractor.id === values.contractorId
  )?.name
  const categoryName = options.categories.find(
    (category) => category.id === values.categoryId
  )?.name
  const subcategoryName = options.categories.find(
    (category) => category.id === values.subcategoryId
  )?.name
  const environmentalCategoryName = options.categories.find(
    (category) => category.id === values.environmentalCategoryId
  )?.name

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        if (currentStep < lastStep) {
          goNext()
          return
        }
        void handleSubmit(false)
      }}
      noValidate
    >
      {staleVersion ? (
        <Alert>
          <AlertTitle>
            This finding changed while you were editing it
          </AlertTitle>
          <AlertDescription>
            The saved copy is newer than the one on your screen. Reload it
            before saving so you do not overwrite the newer values.
          </AlertDescription>
          {onRefresh ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onRefresh}
            >
              Reload the saved copy
            </Button>
          ) : null}
        </Alert>
      ) : null}

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>The finding could not be saved</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {showSummary && errorEntries.length > 0 ? (
        <Alert variant="destructive">
          <AlertTitle>
            {errorEntries.length} field{errorEntries.length === 1 ? "" : "s"}{" "}
            need attention before submission
          </AlertTitle>
          <AlertDescription>
            <ul className="ml-4 list-disc">
              {errorEntries.map(([field, message]) => (
                <li key={field}>{message}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}

      <Wizard
        steps={STEPS}
        current={currentStep}
        onStepChange={goToStep}
        invalidSteps={invalidSteps}
      >
        {currentStep === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle as="h2">General information</CardTitle>
              <CardDescription>
                Who raised the finding, where it happened, and when it has to be
                closed.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="classification">Classification</Label>
                <Select
                  value={values.classification}
                  disabled={readOnly}
                  onValueChange={(value) =>
                    changeClassification(value as "EXTERNAL" | "INTERNAL")
                  }
                >
                  <SelectTrigger id="classification" className="w-full">
                    <SelectValue placeholder="Select a classification" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="EXTERNAL">External</SelectItem>
                      <SelectItem value="INTERNAL">Internal</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="assignmentMode">Assignment</Label>
                <Select
                  value={values.assignmentMode}
                  disabled={readOnly}
                  onValueChange={(value) =>
                    set(
                      "assignmentMode",
                      value as FindingFormValues["assignmentMode"]
                    )
                  }
                >
                  <SelectTrigger id="assignmentMode" className="w-full">
                    <SelectValue placeholder="Select an assignment mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="DIRECT_CONTRACTOR">
                        Assigned to a contractor
                      </SelectItem>
                      <SelectItem value="INTERNAL_POOL">
                        Internal responder pool
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              {values.assignmentMode === "INTERNAL_POOL" ? (
                <p className="text-xs text-muted-foreground md:col-span-2">
                  Internal pool findings are dispatched to eligible responders
                  after submission. The pool filter is configured on the
                  internal pool screen.
                </p>
              ) : null}

              <div className="grid gap-2">
                <Label htmlFor="projectId">Project</Label>
                <Select
                  items={toSelectItems(options.projects)}
                  value={values.projectId}
                  disabled={readOnly}
                  onValueChange={(value) => set("projectId", String(value))}
                >
                  <SelectTrigger id="projectId" className="w-full">
                    <SelectValue placeholder="Select a project" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {options.projects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {errors.projectId ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.projectId}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="findingDateTime">Finding date and time</Label>
                <Input
                  id="findingDateTime"
                  type="datetime-local"
                  disabled={readOnly}
                  value={values.findingDateTime}
                  aria-invalid={Boolean(errors.findingDateTime)}
                  onChange={(event) =>
                    set("findingDateTime", event.target.value)
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Qatar local time (Asia/Qatar).
                </p>
                {errors.findingDateTime ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.findingDateTime}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="areaId">Area</Label>
                <Select
                  items={toSelectItems(areaRoots)}
                  value={selectedRootId}
                  disabled={readOnly}
                  onValueChange={(value) => setValues((current) => ({
                    ...current, areaId: String(value), areaSelectionTouched: true,
                  }))}
                >
                  <SelectTrigger id="areaId" className="w-full">
                    <SelectValue placeholder="Select an area" />
                  </SelectTrigger>
                  <SelectContent>
                    {areaRoots.map((root) => <SelectItem key={root.id} value={root.id}>{root.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Label htmlFor="subAreaId">Sub-area</Label>
                <Select items={toSelectItems(areaChildren(selectedRootId))} value={selectedSubAreaId} disabled={readOnly || !selectedRootId} onValueChange={(value) => setValues((current) => ({ ...current, areaId: String(value), areaSelectionTouched: true }))}>
                  <SelectTrigger id="subAreaId" className="w-full"><SelectValue placeholder="Select a sub-area (optional)" /></SelectTrigger>
                  <SelectContent>{areaChildren(selectedRootId).map((area) => <SelectItem key={area.id} value={area.id}>{area.name}</SelectItem>)}</SelectContent>
                </Select>
                <Label htmlFor="subSubAreaId">Sub-sub-area</Label>
                <Select items={toSelectItems(areaChildren(selectedSubAreaId))} value={selectedSubSubAreaId} disabled={readOnly || !selectedSubAreaId} onValueChange={(value) => setValues((current) => ({ ...current, areaId: String(value), areaSelectionTouched: true }))}>
                  <SelectTrigger id="subSubAreaId" className="w-full"><SelectValue placeholder="Select a sub-sub-area (optional)" /></SelectTrigger>
                  <SelectContent>{areaChildren(selectedSubAreaId).map((area) => <SelectItem key={area.id} value={area.id}>{area.name}</SelectItem>)}</SelectContent>
                </Select>
                {errors.areaId ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.areaId}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="superApproverId">Super-Approver</Label>
                <Select
                  items={toSelectItems(options.superApprovers ?? [])}
                  value={values.superApproverId ?? ""}
                  disabled={readOnly}
                  onValueChange={(value) =>
                    set("superApproverId", String(value))
                  }
                >
                  <SelectTrigger id="superApproverId" className="w-full">
                    <SelectValue placeholder="Select an Approver" />
                  </SelectTrigger>
                  <SelectContent>
                    {(options.superApprovers ?? []).map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  The Issuer assigns the finding-specific Super-Approver. Only
                  that person can withdraw the finding.
                </p>
                {errors.superApproverId ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.superApproverId}
                  </p>
                ) : null}
              </div>
              {mode === "edit" &&
              requireSuperApproverReason &&
              values.superApproverId &&
              values.superApproverId !== initialValues?.superApproverId ? (
                <div className="grid gap-2">
                  <Label htmlFor="superApproverReason">
                    Reassignment reason
                  </Label>
                  <Input
                    id="superApproverReason"
                    value={values.superApproverReason ?? ""}
                    onChange={(event) =>
                      set("superApproverReason", event.target.value)
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    A reason is recorded in the finding history.
                  </p>
                  {errors.superApproverReason ? (
                    <p role="alert" className="text-xs text-destructive">
                      {errors.superApproverReason}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="grid gap-2">
                <Label htmlFor="place">Place of finding</Label>
                <Input
                  id="place"
                  disabled
                  value={displayedPlace}
                  aria-invalid={Boolean(errors.place)}
                />
                {errors.place ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.place}
                  </p>
                ) : null}
              </div>

              {!isInternal ? (
                <>
                  <div className="grid gap-2">
                    <Label htmlFor="contractorId">Contractor</Label>
                    <Select
                      items={toSelectItems(options.contractors)}
                      value={values.contractorId}
                      disabled={readOnly}
                      onValueChange={(value) =>
                        set("contractorId", String(value))
                      }
                    >
                      <SelectTrigger id="contractorId" className="w-full">
                        <SelectValue placeholder="Select a contractor" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {options.contractors.map((contractor) => (
                            <SelectItem
                              key={contractor.id}
                              value={contractor.id}
                            >
                              {contractor.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    {errors.contractorId ? (
                      <p role="alert" className="text-xs text-destructive">
                        {errors.contractorId}
                      </p>
                    ) : null}
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="supervisorAvailable">
                      Supervisor available
                    </Label>
                    <Select
                      value={values.supervisorAvailable}
                      disabled={readOnly}
                      onValueChange={(value) =>
                        set(
                          "supervisorAvailable",
                          value as FindingFormValues["supervisorAvailable"]
                        )
                      }
                    >
                      <SelectTrigger
                        id="supervisorAvailable"
                        className="w-full"
                      >
                        <SelectValue placeholder="Select an option" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="yes">Yes</SelectItem>
                          <SelectItem value="no">No</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    {errors.supervisorAvailable ? (
                      <p role="alert" className="text-xs text-destructive">
                        {errors.supervisorAvailable}
                      </p>
                    ) : null}
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="safetyOfficerAvailable">
                      Safety officer available
                    </Label>
                    <Select
                      value={values.safetyOfficerAvailable}
                      disabled={readOnly}
                      onValueChange={(value) =>
                        set(
                          "safetyOfficerAvailable",
                          value as FindingFormValues["safetyOfficerAvailable"]
                        )
                      }
                    >
                      <SelectTrigger
                        id="safetyOfficerAvailable"
                        className="w-full"
                      >
                        <SelectValue placeholder="Select an option" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="yes">Yes</SelectItem>
                          <SelectItem value="no">No</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    {errors.safetyOfficerAvailable ? (
                      <p role="alert" className="text-xs text-destructive">
                        {errors.safetyOfficerAvailable}
                      </p>
                    ) : null}
                  </div>
                </>
              ) : null}

              <div className="grid gap-2">
                <Label htmlFor="investigationRequired">
                  Investigation required
                </Label>
                <Select
                  value={values.investigationRequired ? "yes" : "no"}
                  disabled={readOnly}
                  onValueChange={(value) =>
                    set("investigationRequired", value === "yes")
                  }
                >
                  <SelectTrigger id="investigationRequired" className="w-full">
                    <SelectValue placeholder="Select an option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="yes">Yes</SelectItem>
                      <SelectItem value="no">No</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {values.investigationRequired ? (
                  <p className="text-xs text-muted-foreground">
                    The contractor must attach an investigation report before
                    the response can be submitted for verification.
                  </p>
                ) : null}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="targetDateTime">Target date</Label>
                <Input
                  id="targetDateTime"
                  type="date"
                  disabled={readOnly}
                  value={values.targetDateTime}
                  aria-invalid={Boolean(errors.targetDateTime)}
                  onChange={(event) =>
                    set("targetDateTime", event.target.value)
                  }
                />
                {errors.targetDateTime ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.targetDateTime}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ) : null}

        {currentStep === 1 ? (
          <Card>
            <CardHeader>
              <CardTitle as="h2">Observation details</CardTitle>
              <CardDescription>
                What was observed, how it was classified, and the immediate
                action taken.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="findingType">Finding type</Label>
                <Select
                  value={values.findingType}
                  disabled={readOnly}
                  onValueChange={(value) => set("findingType", String(value))}
                >
                  <SelectTrigger id="findingType" className="w-full">
                    <SelectValue placeholder="Select a finding type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {options.findingTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {errors.findingType ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.findingType}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="categoryId">Main category</Label>
                <Select
                  items={toSelectItems(mainCategories)}
                  value={values.categoryId}
                  disabled={readOnly}
                  onValueChange={(value) => {
                    set("categoryId", String(value))
                    set("subcategoryId", "")
                  }}
                >
                  <SelectTrigger id="categoryId" className="w-full">
                    <SelectValue placeholder="Select a main category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {mainCategories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {errors.categoryId ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.categoryId}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="subcategoryId">Sub category</Label>
                <Select
                  items={toSelectItems(subcategories)}
                  value={values.subcategoryId}
                  disabled={readOnly || subcategories.length === 0}
                  onValueChange={(value) => set("subcategoryId", String(value))}
                >
                  <SelectTrigger id="subcategoryId" className="w-full">
                    <SelectValue
                      placeholder={
                        subcategories.length === 0
                          ? "No sub categories for this main category"
                          : "Select a sub category"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {subcategories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="potentialConsequence">
                  Potential consequence
                </Label>
                <Select
                  value={values.potentialConsequence}
                  disabled={readOnly}
                  onValueChange={(value) =>
                    set("potentialConsequence", String(value))
                  }
                >
                  <SelectTrigger id="potentialConsequence" className="w-full">
                    <SelectValue placeholder="Select a consequence" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {options.consequences.map((consequence) => (
                        <SelectItem key={consequence} value={consequence}>
                          {consequence}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {errors.potentialConsequence ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.potentialConsequence}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-2 md:col-span-2">
                <RichTextEditor
                  id="consequenceExplanation"
                  label="Consequence explanation"
                  value={values.consequenceExplanation}
                  disabled={readOnly}
                  rows={3}
                  onChange={(value) => set("consequenceExplanation", value)}
                />
              </div>

              <div className="grid gap-2 md:col-span-2">
                <Label htmlFor="activity">Activity</Label>
                <Input
                  id="activity"
                  disabled={readOnly}
                  value={values.activity}
                  aria-invalid={Boolean(errors.activity)}
                  onChange={(event) => set("activity", event.target.value)}
                />
                {errors.activity ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.activity}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-2 md:col-span-2">
                <RichTextEditor
                  id="description"
                  label="Finding description"
                  required
                  value={values.description}
                  disabled={readOnly}
                  invalid={Boolean(errors.description)}
                  rows={5}
                  onChange={(value) => set("description", value)}
                />
                {errors.description ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.description}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-2 md:col-span-2">
                <RichTextEditor
                  id="immediateRectification"
                  label="Immediate rectification"
                  value={values.immediateRectification}
                  disabled={readOnly}
                  rows={3}
                  onChange={(value) => set("immediateRectification", value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="projectPhase">Project phase</Label>
                <Select
                  value={values.projectPhase}
                  disabled={readOnly}
                  onValueChange={(value) => set("projectPhase", String(value))}
                >
                  <SelectTrigger id="projectPhase" className="w-full">
                    <SelectValue placeholder="Select a phase" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {options.projectPhases.map((phase) => (
                        <SelectItem key={phase} value={phase}>
                          {phase}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {errors.projectPhase ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.projectPhase}
                  </p>
                ) : null}
              </div>

              {isEnvironmental ? (
                <div className="grid gap-2">
                  <Label htmlFor="environmentalCategoryId">
                    Environmental category
                  </Label>
                  <Select
                    items={toSelectItems(environmentalCategories)}
                    value={values.environmentalCategoryId}
                    disabled={readOnly}
                    onValueChange={(value) =>
                      set("environmentalCategoryId", String(value))
                    }
                  >
                    <SelectTrigger
                      id="environmentalCategoryId"
                      className="w-full"
                    >
                      <SelectValue placeholder="Select an environmental category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {environmentalCategories.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {currentStep === 2 ? (
          <Card>
            <CardHeader>
              <CardTitle as="h2">Attachments and evidence</CardTitle>
              <CardDescription>
                Photographs and documents that support the observation. Files
                are uploaded with the submission.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FileDropZone
                title="Evidence files"
                description="Images, PDF, and Office documents. Evidence can also be added from the finding details screen after the record exists."
                maxFileNumber={10}
                maxFileSize={5 * 1024 * 1024}
                fileTypes={[
                  FileType.IMAGE,
                  FileType.PDF,
                  FileType.WORD,
                  FileType.EXCEL,
                  FileType.POWERPOINT,
                ]}
                files={files}
                onFilesChange={setFiles}
                disabled={readOnly}
              />
            </CardContent>
          </Card>
        ) : null}

        {currentStep === 3 ? (
          <Card>
            <CardHeader>
              <CardTitle as="h2">Review and submit</CardTitle>
              <CardDescription>
                Check the finding before you submit it for approval. You can
                reopen any step to change a value.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <dl className="grid gap-4 sm:grid-cols-2">
                <ReviewItem
                  label="Classification"
                  value={
                    values.classification === "INTERNAL"
                      ? "Internal"
                      : "External"
                  }
                />
                <ReviewItem
                  label="Assignment"
                  value={
                    values.assignmentMode === "INTERNAL_POOL"
                      ? "Internal responder pool"
                      : "Assigned to a contractor"
                  }
                />
                <ReviewItem label="Project" value={projectName} />
                <ReviewItem
                  label="Finding date and time"
                  value={values.findingDateTime}
                />
                <ReviewItem label="Area" value={areaName} />
                <ReviewItem label="Place of finding" value={displayedPlace} />
                {values.classification === "EXTERNAL" ? (
                  <>
                    <ReviewItem label="Contractor" value={contractorName} />
                    <ReviewItem
                      label="Supervisor available"
                      value={
                        values.supervisorAvailable === "yes"
                          ? "Yes"
                          : values.supervisorAvailable === "no"
                            ? "No"
                            : undefined
                      }
                    />
                    <ReviewItem
                      label="Safety officer available"
                      value={
                        values.safetyOfficerAvailable === "yes"
                          ? "Yes"
                          : values.safetyOfficerAvailable === "no"
                            ? "No"
                            : undefined
                      }
                    />
                  </>
                ) : null}
                <ReviewItem
                  label="Investigation required"
                  value={values.investigationRequired ? "Yes" : "No"}
                />
                <ReviewItem
                  label="Target date"
                  value={values.targetDateTime}
                />
                <ReviewItem label="Finding type" value={values.findingType} />
                <ReviewItem label="Main category" value={categoryName} />
                <ReviewItem label="Sub category" value={subcategoryName} />
                <ReviewItem
                  label="Potential consequence"
                  value={values.potentialConsequence}
                />
                <ReviewItem label="Activity" value={values.activity} />
                <ReviewItem label="Project phase" value={values.projectPhase} />
                <ReviewItem
                  label="Super-Approver"
                  value={
                    (options.superApprovers ?? []).find(
                      (member) => member.id === values.superApproverId
                    )?.name ?? "Not assigned"
                  }
                />
                {isEnvironmental ? (
                  <ReviewItem
                    label="Environmental category"
                    value={environmentalCategoryName}
                  />
                ) : null}
              </dl>

              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium">Finding description</p>
                <p className="text-sm text-muted-foreground">
                  {stripHtml(values.description) || "Not provided"}
                </p>
              </div>

              {values.consequenceExplanation ? (
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium">Consequence explanation</p>
                  <p className="text-sm text-muted-foreground">
                    {stripHtml(values.consequenceExplanation)}
                  </p>
                </div>
              ) : null}

              {values.immediateRectification ? (
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium">Immediate rectification</p>
                  <p className="text-sm text-muted-foreground">
                    {stripHtml(values.immediateRectification)}
                  </p>
                </div>
              ) : null}

              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium">Evidence</p>
                {files.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No evidence has been selected.
                  </p>
                ) : (
                  <ul className="list-disc pl-5 text-sm text-muted-foreground">
                    {files.map((file) => (
                      <li key={`${file.name}-${file.size}-${file.lastModified}`}>
                        {file.name}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </Wizard>

      <div className="flex flex-wrap items-center gap-2">
        {currentStep > 0 ? (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={goBack}
          >
            Back
          </Button>
        ) : null}

        {currentStep < lastStep ? (
          // The key keeps the Next button a different DOM node from the Submit
          // button. Without it React patches the same <button> in place on the
          // Review step, and the browser runs the click's default action after
          // the patch, submitting the form as soon as Next is clicked.
          <Button
            key="next"
            type="button"
            disabled={busy || readOnly}
            onClick={(event) => {
              event.preventDefault()
              goNext()
            }}
          >
            Next
          </Button>
        ) : (
          <Button key="submit" type="submit" disabled={busy || readOnly}>
            {busy ? "Submitting…" : "Submit for approval"}
          </Button>
        )}

        <Button
          type="button"
          variant="outline"
          disabled={busy || readOnly}
          onClick={() => void handleSubmit(true)}
        >
          {busy ? "Saving…" : "Save draft"}
        </Button>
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
            <AlertDialogTitle>Discard this finding?</AlertDialogTitle>
            <AlertDialogDescription>
              You have completed the last step. If you leave now, the values on
              this form will not be saved.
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

/** Converts the form values into the API payload. */
export function toCreateFindingPayload(values: FindingFormValues) {
  const payload: Record<string, unknown> = {
    classification: values.classification,
    assignmentMode: values.assignmentMode,
    projectId: values.projectId,
    findingDateTime: siteLocalToIso(values.findingDateTime),
    ...(values.areaSelectionTouched === false ? {} : { areaId: values.areaId }),
    investigationRequired: values.investigationRequired,
    targetDateTime: siteDateToEndOfDayIso(values.targetDateTime),
    findingType: values.findingType,
    categoryId: values.categoryId,
    potentialConsequence: values.potentialConsequence,
    activity: values.activity.trim(),
    description: values.description,
    projectPhase: values.projectPhase,
    superApproverId: values.superApproverId || undefined,
    superApproverReason: values.superApproverReason?.trim() || undefined,
  }

  if (values.classification === "EXTERNAL") {
    payload.contractorId = values.contractorId
    payload.supervisorAvailable =
      values.supervisorAvailable === ""
        ? undefined
        : values.supervisorAvailable === "yes"
    payload.safetyOfficerAvailable =
      values.safetyOfficerAvailable === ""
        ? undefined
        : values.safetyOfficerAvailable === "yes"
  }

  if (values.subcategoryId) payload.subcategoryId = values.subcategoryId
  if (values.consequenceExplanation.trim())
    payload.consequenceExplanation = values.consequenceExplanation
  if (values.immediateRectification.trim())
    payload.immediateRectification = values.immediateRectification
  if (values.environmentalCategoryId)
    payload.environmentalCategoryId = values.environmentalCategoryId

  return payload
}

/** Converts a stored finding into the form values used to edit it. */
export function toFindingFormValues(finding: {
  classification: string
  assignmentMode: string
  projectId: string
  findingDateTime: string
  areaId: string
  place: string
  contractorId?: string | null
  supervisorAvailable?: boolean | null
  safetyOfficerAvailable?: boolean | null
  investigationRequired: boolean
  targetDateTime: string
  findingType: string
  categoryId: string
  subcategoryId?: string | null
  potentialConsequence: string
  consequenceExplanation?: string | null
  activity: string
  description: string
  immediateRectification?: string | null
  projectPhase: string
  superApproverId?: string | null
  environmentalCategoryId?: string | null
}): FindingFormValues {
  return {
    classification:
      finding.classification === "INTERNAL" ? "INTERNAL" : "EXTERNAL",
    assignmentMode:
      finding.assignmentMode === "INTERNAL_POOL"
        ? "INTERNAL_POOL"
        : "DIRECT_CONTRACTOR",
    projectId: finding.projectId ?? "",
    findingDateTime: isoToSiteLocal(finding.findingDateTime),
    areaId: finding.areaId ?? "",
    areaSelectionTouched: false,
    place: finding.place ?? "",
    contractorId: finding.contractorId ?? "",
    supervisorAvailable:
      finding.supervisorAvailable === null ||
      finding.supervisorAvailable === undefined
        ? ""
        : finding.supervisorAvailable
          ? "yes"
          : "no",
    safetyOfficerAvailable:
      finding.safetyOfficerAvailable === null ||
      finding.safetyOfficerAvailable === undefined
        ? ""
        : finding.safetyOfficerAvailable
          ? "yes"
          : "no",
    investigationRequired: Boolean(finding.investigationRequired),
    targetDateTime: isoToSiteDate(finding.targetDateTime),
    findingType: finding.findingType ?? "",
    categoryId: finding.categoryId ?? "",
    subcategoryId: finding.subcategoryId ?? "",
    potentialConsequence: finding.potentialConsequence ?? "",
    consequenceExplanation: finding.consequenceExplanation ?? "",
    activity: finding.activity ?? "",
    description: finding.description ?? "",
    immediateRectification: finding.immediateRectification ?? "",
    projectPhase: finding.projectPhase ?? "",
    superApproverId: finding.superApproverId ?? "",
    superApproverReason: "",
    environmentalCategoryId: finding.environmentalCategoryId ?? "",
  }
}
