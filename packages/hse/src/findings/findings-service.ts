"use client"

import {
  findingsControllerAddAttachmentsV1Mutation,
  findingsControllerAddCommentV1Mutation,
  findingsControllerApproveV1Mutation,
  findingsControllerAssignSuperApproverV1Mutation,
  findingsControllerCloseV1Mutation,
  findingsControllerCreateCorrectionV1Mutation,
  findingsControllerCreateV1Mutation,
  findingsControllerDecideExtensionV1Mutation,
  findingsControllerFindAllV1Options,
  findingsControllerFindOneV1Options,
  findingsControllerRejectV1Mutation,
  findingsControllerRequestExtensionV1Mutation,
  findingsControllerReturnToContractorV1Mutation,
  findingsControllerReturnToInitiatorV1Mutation,
  findingsControllerSubmitResponseV1Mutation,
  findingsControllerSubmitV1Mutation,
  findingsControllerUpdateAnnotationsV1Mutation,
  findingsControllerUpdateV1Mutation,
  findingsControllerWithdrawV1Mutation,
  findingsLifecycleControllerCreateResponseV1Mutation,
  findingsLifecycleControllerUpdateResponseV1Mutation,
} from "@workspace/api-client/tanstack"
import type {
  AnnotationStrokeDto,
  CreateCycleResponseDto,
  CreateFindingDto,
  FindingsControllerFindAllV1Data,
  UpdateFindingDto,
} from "@workspace/api-client"
import { requestHeaders } from "../mutation"
import "../api"

type FindingsListQuery = NonNullable<FindingsControllerFindAllV1Data["query"]>

/** The columns the register can show, in their default order. */
export const REGISTER_COLUMNS = [
  { key: "recordNumber", label: "Finding Number" },
  { key: "findingDateTime", label: "Date Raised" },
  { key: "findingType", label: "Finding Type" },
  { key: "category", label: "Category" },
  { key: "place", label: "Place" },
  { key: "contractor", label: "Contractor" },
  { key: "targetDateTime", label: "Target Date" },
  { key: "status", label: "Status" },
  { key: "daysOpen", label: "Days Open" },
  { key: "observer", label: "Initiator" },
] as const

export type RegisterColumnKey = (typeof REGISTER_COLUMNS)[number]["key"]

export type FindingsListParams = {
  page?: number
  limit?: number
  search?: string
  status?: string[]
  classification?: string[]
  projectId?: string[]
  areaId?: string[]
  categoryId?: string[]
  contractorId?: string[]
  observerId?: string
  sortBy?: FindingsListQuery["sortBy"]
}

/**
 * Encodes a filter that can hold more than one value.
 *
 * The API combines repeated filter values with `and`, so the values of a
 * multi-value filter travel as a single `in` expression.
 */
export function encodeFilter(values?: string[]): string[] | undefined {
  if (!values || values.length === 0) {
    return undefined
  }
  if (values.length === 1) {
    return values
  }
  return [`$in:${values.join(",")}`]
}

/** The query the register reads with its filters, sorting, and page. */
export function findingsListQuery(params: FindingsListParams) {
  return {
    page: params.page,
    limit: params.limit,
    search: params.search,
    "filter.status": encodeFilter(params.status),
    "filter.classification": encodeFilter(params.classification),
    "filter.projectId": encodeFilter(params.projectId),
    "filter.areaId": encodeFilter(params.areaId),
    "filter.categoryId": encodeFilter(params.categoryId),
    "filter.contractorId": encodeFilter(params.contractorId),
    "filter.observerId": encodeFilter(
      params.observerId ? [params.observerId] : undefined,
    ),
    sortBy: params.sortBy,
  }
}

/** The options of the register query. */
export function findingsListOptions(params: FindingsListParams) {
  return findingsControllerFindAllV1Options({
    query: findingsListQuery(params),
    headers: requestHeaders,
  })
}

/** The options of the query that reads one finding. */
export function findingOptions(id: string) {
  return findingsControllerFindOneV1Options({
    path: { id },
    headers: requestHeaders,
  })
}

/**
 * The options of the mutation that creates a finding.
 *
 * The endpoint is multipart so the initial evidence travels with the form
 * submission.
 */
export function createFindingOptions(
  dto: CreateFindingDto,
  files: File[] = []
) {
  return findingsControllerCreateV1Mutation({
    body: {
      data: dto,
      files: files.length > 0 ? files : undefined,
    },
  })
}

/** The options of the mutation that updates an owned draft. */
export function updateFindingOptions(id: string, dto: UpdateFindingDto) {
  return findingsControllerUpdateV1Mutation({ path: { id }, body: dto })
}

/** The options of the mutation that asks for a correction. */
export function createCorrectionOptions(id: string) {
  return findingsControllerCreateCorrectionV1Mutation({ path: { id } })
}

/** The options of the mutation that submits a finding for approval. */
export function submitFindingOptions(id: string, comment?: string) {
  return findingsControllerSubmitV1Mutation({ path: { id }, body: { comment } })
}

/** The options of the mutation that approves a finding. */
export function approveFindingOptions(
  id: string,
  approverSignature: string,
  comment?: string
) {
  return findingsControllerApproveV1Mutation({
    path: { id },
    body: { approverSignature, comment },
  })
}

/** The options of the mutation that sends a finding back to its initiator. */
export function returnFindingToInitiatorOptions(id: string, reason: string) {
  return findingsControllerReturnToInitiatorV1Mutation({
    path: { id },
    body: { reason },
  })
}

/** The options of the mutation that sends a finding back to the contractor. */
export function returnFindingToContractorOptions(id: string, reason: string) {
  return findingsControllerReturnToContractorV1Mutation({
    path: { id },
    body: { reason },
  })
}

/** The options of the mutation that rejects a finding. */
export function rejectFindingOptions(id: string, reason: string) {
  return findingsControllerRejectV1Mutation({ path: { id }, body: { reason } })
}

/** The options of the mutation that asks for a later target date. */
export function requestExtensionOptions(
  id: string,
  newTargetDateTime: string,
  reason: string
) {
  return findingsControllerRequestExtensionV1Mutation({
    path: { id },
    body: { newTargetDateTime, reason },
  })
}

/** The options of the mutation that answers an extension request. */
export function decideExtensionOptions(
  id: string,
  extensionId: string,
  approved: boolean,
  comment: string
) {
  return findingsControllerDecideExtensionV1Mutation({
    path: { id, extensionId },
    body: { approved, comment },
  })
}

/** The options of the mutation that closes a verified finding. */
export function closeFindingOptions(
  id: string,
  body: {
    preventiveCompletionTime: string
    comment: string
    verifierSignature: string
  }
) {
  return findingsControllerCloseV1Mutation({ path: { id }, body })
}

/** The options of the mutation that withdraws a finding. */
export function withdrawFindingOptions(id: string, reason: string) {
  return findingsControllerWithdrawV1Mutation({
    path: { id },
    body: { reason },
  })
}

/**
 * The options of the mutation that hands the verification authority of a
 * finding to another Super Approver.
 *
 * Without this handover only the Initiator of the record may accept a
 * response and close it.
 */
export function assignSuperApproverOptions(
  id: string,
  body: { superApproverId: string; comment?: string }
) {
  return findingsControllerAssignSuperApproverV1Mutation({ path: { id }, body })
}

/** The options of the mutation that adds a comment to a finding. */
export function addCommentOptions(id: string, comment: string) {
  return findingsControllerAddCommentV1Mutation({
    path: { id },
    body: { comment },
  })
}

/**
 * The options of the mutation that records a contractor response with its
 * proof documents.
 */
export function submitContractorResponseOptions(
  id: string,
  dto: CreateCycleResponseDto,
  files: File[] = [],
  investigationReport?: File | null
) {
  return findingsLifecycleControllerCreateResponseV1Mutation({
    path: { id },
    body: {
      data: dto,
      files: files.length > 0 ? files : undefined,
      investigationReport: investigationReport ?? undefined,
    },
  })
}

/** The options of the mutation that revises a returned response. */
export function updateContractorResponseOptions(
  id: string,
  dto: Partial<CreateCycleResponseDto>,
  files: File[] = []
) {
  return findingsLifecycleControllerUpdateResponseV1Mutation({
    path: { id },
    body: {
      data: dto,
      files: files.length > 0 ? files : undefined,
    },
  })
}

/**
 * The options of the mutation that attaches more evidence to a finding.
 *
 * The endpoint is multipart so the bytes travel straight to the private
 * object storage; the backend records the attachment and its uploader.
 */
export function attachEvidenceOptions(id: string, files: File[] = []) {
  return findingsControllerAddAttachmentsV1Mutation({
    path: { id },
    body: {
      files: files.length > 0 ? files : undefined,
    },
  })
}

/**
 * The options of the mutation that stores the freehand marks drawn over an
 * evidence photograph.
 *
 * The photograph itself is never replaced: the strokes are kept with the
 * attachment and redrawn on top of the original.
 */
export function saveAnnotationsOptions(
  id: string,
  attachmentId: string,
  strokes: AnnotationStrokeDto[]
) {
  return findingsControllerUpdateAnnotationsV1Mutation({
    path: { id, attachmentId },
    body: { strokes },
  })
}
