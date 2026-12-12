"use client"

import { useMutation, useQuery } from "@tanstack/react-query"
import type {
  CreateCycleResponseDto,
  CreateFindingDto,
  UpdateFindingDto,
} from "@workspace/api-client"
import {
  addCommentOptions,
  approveFindingOptions,
  assignSuperApproverOptions,
  attachEvidenceOptions,
  closeFindingOptions,
  createCorrectionOptions,
  createFindingOptions,
  decideExtensionOptions,
  findingOptions,
  findingsListOptions,
  rejectFindingOptions,
  requestExtensionOptions,
  returnFindingToContractorOptions,
  returnFindingToInitiatorOptions,
  saveAnnotationsOptions,
  submitContractorResponseOptions,
  submitFindingOptions,
  updateContractorResponseOptions,
  updateFindingOptions,
  withdrawFindingOptions,
  type FindingsListParams,
} from "./findings/findings-service"
import { requestHeaders, useScopedMutation } from "./mutation"
import type { AnnotationStroke } from "./findings/finding-types"

/** The queries of the finding register and of a single finding. */
export const FINDING_QUERY_IDS = {
  register: "findingsControllerFindAllV1",
  record: "findingsControllerFindOneV1",
} as const

/** The register list with the filters, sorting, and page held by the caller. */
export function useFindingsList(params: FindingsListParams) {
  return useQuery(findingsListOptions(params))
}

/** A single finding with its nested workflow, comments, and attachments. */
export function useFinding(id: string | undefined) {
  return useQuery({
    ...findingOptions(id ?? ""),
    enabled: Boolean(id),
  })
}

/**
 * The lifecycle mutations that a finding detail screen exposes.
 *
 * Every mutation invalidates the finding and the register so the two views
 * never disagree about the status of a record.
 */
export function useFindingActions(id: string) {
  const invalidates = [FINDING_QUERY_IDS.record, FINDING_QUERY_IDS.register]

  const submit = useScopedMutation(
    submitFindingOptions(id, undefined),
    (body: { comment?: string }) => ({
      path: { id },
      body,
      headers: requestHeaders,
    }),
    invalidates
  )

  const approve = useScopedMutation(
    approveFindingOptions(id, "", undefined),
    (body: { signature: string; comment?: string }) => ({
      path: { id },
      body: {
        approverSignature: body.signature,
        comment: body.comment,
      },
      headers: requestHeaders,
    }),
    invalidates
  )

  const returnToInitiator = useScopedMutation(
    returnFindingToInitiatorOptions(id, ""),
    (body: { reason: string }) => ({
      path: { id },
      body,
      headers: requestHeaders,
    }),
    invalidates
  )

  const returnToContractor = useScopedMutation(
    returnFindingToContractorOptions(id, ""),
    (body: { reason: string }) => ({
      path: { id },
      body,
      headers: requestHeaders,
    }),
    invalidates
  )

  const reject = useScopedMutation(
    rejectFindingOptions(id, ""),
    (body: { reason: string }) => ({
      path: { id },
      body,
      headers: requestHeaders,
    }),
    invalidates
  )

  const requestExtension = useScopedMutation(
    requestExtensionOptions(id, "", ""),
    (body: { newTargetDateTime: string; reason: string }) => ({
      path: { id },
      body,
      headers: requestHeaders,
    }),
    invalidates
  )

  const decideExtension = useScopedMutation(
    decideExtensionOptions(id, "", false, ""),
    (body: { extensionId: string; approved: boolean; comment: string }) => ({
      path: { id, extensionId: body.extensionId },
      body: { approved: body.approved, comment: body.comment },
      headers: requestHeaders,
    }),
    invalidates
  )

  const close = useScopedMutation(
    closeFindingOptions(id, {
      preventiveCompletionTime: "",
      comment: "",
      verifierSignature: "",
    }),
    (body: {
      preventiveCompletionTime: string
      comment: string
      verifierSignature: string
    }) => ({
      path: { id },
      body,
      headers: requestHeaders,
    }),
    invalidates
  )

  const withdraw = useScopedMutation(
    withdrawFindingOptions(id, ""),
    (body: { reason: string }) => ({
      path: { id },
      body,
      headers: requestHeaders,
    }),
    invalidates
  )

  const assignSuperApprover = useScopedMutation(
    assignSuperApproverOptions(id, { superApproverId: "" }),
    (body: { superApproverId: string; comment?: string }) => ({
      path: { id },
      body,
      headers: requestHeaders,
    }),
    invalidates
  )

  const addComment = useScopedMutation(
    addCommentOptions(id, ""),
    (body: { comment: string }) => ({
      path: { id },
      body,
      headers: requestHeaders,
    }),
    invalidates
  )

  const createCorrection = useScopedMutation(
    createCorrectionOptions(id),
    () => ({
      path: { id },
      headers: requestHeaders,
    }),
    invalidates
  )

  const update = useScopedMutation(
    updateFindingOptions(id, {}),
    (body: UpdateFindingDto) => ({
      path: { id },
      body,
      headers: requestHeaders,
    }),
    invalidates
  )

  const submitResponse = useScopedMutation(
    submitContractorResponseOptions(id, {} as CreateCycleResponseDto),
    (body: {
      dto: CreateCycleResponseDto
      files?: File[]
      investigationReport?: File | null
    }) => ({
      path: { id },
      body: {
        data: body.dto,
        files: body.files && body.files.length > 0 ? body.files : undefined,
        investigationReport: body.investigationReport ?? undefined,
      },
      headers: requestHeaders,
    }),
    invalidates
  )

  const updateResponse = useScopedMutation(
    updateContractorResponseOptions(id, {}),
    (body: { dto: Partial<CreateCycleResponseDto>; files?: File[] }) => ({
      path: { id },
      body: {
        data: body.dto,
        files: body.files && body.files.length > 0 ? body.files : undefined,
      },
      headers: requestHeaders,
    }),
    invalidates
  )

  const attachEvidence = useScopedMutation(
    attachEvidenceOptions(id),
    (body: { files: File[] }) => ({
      path: { id },
      body: {
        files: body.files.length > 0 ? body.files : undefined,
      },
      headers: requestHeaders,
    }),
    invalidates
  )

  const saveAnnotations = useScopedMutation(
    saveAnnotationsOptions(id, "", []),
    (body: { attachmentId: string; strokes: AnnotationStroke[] }) => ({
      path: { id, attachmentId: body.attachmentId },
      body: { strokes: body.strokes },
      headers: requestHeaders,
    }),
    invalidates
  )

  return {
    submit,
    approve,
    returnToInitiator,
    returnToContractor,
    reject,
    requestExtension,
    decideExtension,
    close,
    withdraw,
    assignSuperApprover,
    addComment,
    createCorrection,
    update,
    submitResponse,
    updateResponse,
    attachEvidence,
    saveAnnotations,
  }
}

/** Creates a finding or a draft and navigates to the stored record. */
export function useCreateFinding() {
  return useScopedMutation(
    createFindingOptions({} as CreateFindingDto),
    (body: { dto: CreateFindingDto; files?: File[] }) => ({
      body: {
        data: body.dto,
        files: body.files && body.files.length > 0 ? body.files : undefined,
      },
      headers: requestHeaders,
    }),
    [FINDING_QUERY_IDS.register]
  )
}
