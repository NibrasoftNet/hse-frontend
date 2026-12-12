import type { FileDto, FindingDto } from "@workspace/api-client"
import type { AnnotationValue, FindingRecord } from "./finding-types"

/**
 * Reads a date of the API as an ISO string.
 *
 * The generated client turns the date fields of the contract into `Date`
 * objects, while the shared components format the dates of a record as text.
 */
function toIso(value: Date | string | null | undefined): string | undefined {
  if (value === null || value === undefined) {
    return undefined
  }
  return value instanceof Date ? value.toISOString() : value
}

/**
 * Reduces the published file metadata to the fields the shared components
 * display.
 *
 * A list response can carry an attachment without its file relation, so the
 * summary is optional: a missing file must never take the whole screen down.
 */
function toFileSummary(file: FileDto | undefined) {
  if (!file) {
    return undefined
  }
  return {
    id: file.id,
    mimeType: file.mimeType,
    originalName: file.originalName ?? null,
    size: file.size ?? null,
  }
}

/**
 * Finds the approver of a finding.
 *
 * The approver is the actor of the approval transition, so the decision is
 * read from the workflow events instead of a separate relation.
 */
function toApprover(finding: FindingDto) {
  const approval = (finding.workflowEvents ?? [])
    .filter((event) => event.action?.toUpperCase() === "APPROVE")
    .pop()

  if (!approval?.createdBy) {
    return null
  }

  return {
    id: approval.createdBy.id,
    name: approval.createdBy.name ?? "",
  }
}

/**
 * Adapts the API payload to the shape the shared detail and register
 * components expect.
 *
 * The API publishes the nested relations as separate objects, while the
 * shared components only read the handful of fields they display.
 */
export function toFindingRecord(finding: FindingDto): FindingRecord {
  return {
    ...finding,
    createdAt: toIso(finding.createdAt) ?? "",
    updatedAt: toIso(finding.updatedAt),
    findingDateTime: toIso(finding.findingDateTime) ?? "",
    targetDateTime: toIso(finding.targetDateTime) ?? "",
    project: finding.project
      ? { id: finding.project.id, name: finding.project.name }
      : undefined,
    observer: finding.observer,
    approver: toApprover(finding),
    superApproverId: finding.superApproverId ?? null,
    superApprover: finding.superApprover
      ? {
          id: finding.superApprover.id,
          name: finding.superApprover.name,
          email: finding.superApprover.email,
        }
      : null,
    area: finding.area
      ? { id: finding.area.id, name: finding.area.name }
      : undefined,
    contractor: finding.contractor
      ? { id: finding.contractor.id, name: finding.contractor.name }
      : undefined,
    category: finding.category
      ? {
          id: finding.category.id,
          name: finding.category.name,
          type: finding.category.type,
        }
      : undefined,
    subcategory: finding.subcategory
      ? { id: finding.subcategory.id, name: finding.subcategory.name }
      : undefined,
    environmentalCategory: finding.environmentalCategory
      ? {
          id: finding.environmentalCategory.id,
          name: finding.environmentalCategory.name,
        }
      : undefined,
    comments: (finding.comments ?? []).map((comment) => ({
      id: comment.id,
      comment: comment.comment,
      authorId: comment.authorId,
      createdAt: toIso(comment.createdAt) ?? "",
      author: comment.author,
    })),
    workflowEvents: (finding.workflowEvents ?? []).map((event) => ({
      id: event.id,
      action: event.action,
      fromStatus: event.fromStatus ?? null,
      toStatus: event.toStatus ?? null,
      comment: event.comment ?? null,
      createdAt: toIso(event.createdAt) ?? "",
      createdBy: event.createdBy,
    })),
    targetHistory: (finding.targetHistory ?? []).map((entry) => ({
      id: entry.id,
      requestNumber: entry.requestNumber,
      status: entry.status,
      oldTargetDateTime: toIso(entry.oldTargetDateTime) ?? "",
      newTargetDateTime: toIso(entry.newTargetDateTime) ?? "",
      reason: entry.reason,
      decisionComment: entry.decisionComment ?? null,
      requestedBy: entry.requestedBy,
      decidedBy: entry.decidedBy ?? null,
      decidedAt: toIso(entry.decidedAt) ?? null,
      createdAt: toIso(entry.createdAt) ?? "",
    })),
    attachments: (finding.attachments ?? []).map((attachment) => ({
      id: attachment.id,
      fileId: attachment.fileId,
      purpose: attachment.purpose,
      visibility: attachment.visibility,
      createdAt: toIso(attachment.createdAt),
      annotations: (attachment.annotations as AnnotationValue | null) ?? null,
      file: toFileSummary(attachment.file),
    })),
    responseAttachments: (finding.responseAttachments ?? []).map(
      (attachment) => ({
        id: attachment.id,
        lifecycleId: attachment.lifecycleId,
        cycleNumber: attachment.cycleNumber,
        fileId: attachment.fileId,
        purpose: attachment.purpose,
        visibility: attachment.visibility,
        createdAt: toIso(attachment.createdAt),
        annotations: (attachment.annotations as AnnotationValue | null) ?? null,
        file: toFileSummary(attachment.file),
      })
    ),
    responseRevisions: (finding.responseRevisions ?? []).map((revision) => ({
      id: revision.id,
      cycleNumber: revision.cycleNumber,
      revisionNumber: revision.revisionNumber ?? revision.cycleNumber,
      status: revision.status,
      correctiveAction: revision.correctiveAction ?? null,
      preventiveAction: revision.preventiveAction ?? null,
      completionTime: toIso(revision.completionTime) ?? null,
      supervisorSignature: revision.supervisorSignature ?? null,
      investigationReportFileId: revision.investigationReportFileId ?? null,
      comment: revision.comment ?? null,
      submittedBy: revision.submittedBy ?? null,
      submittedAt: toIso(revision.submittedAt) ?? "",
    })),
  }
}
