export type OptionItem = {
  id: string
  name: string
  parentId?: string | null
  type?: string
}

export type FindingFormValues = {
  classification: "EXTERNAL" | "INTERNAL"
  assignmentMode: "DIRECT_CONTRACTOR" | "INTERNAL_POOL"
  projectId: string
  findingDateTime: string
  areaId: string
  areaSelectionTouched?: boolean
  place: string
  contractorId: string
  supervisorAvailable: "" | "yes" | "no"
  safetyOfficerAvailable: "" | "yes" | "no"
  investigationRequired: boolean
  targetDateTime: string
  findingType: string
  categoryId: string
  subcategoryId: string
  potentialConsequence: string
  consequenceExplanation: string
  activity: string
  description: string
  immediateRectification: string
  projectPhase: string
  superApproverId?: string
  superApproverReason?: string
  environmentalCategoryId: string
}

export type FindingFormOptions = {
  projects: OptionItem[]
  areas: OptionItem[]
  categories: OptionItem[]
  findingTypes: string[]
  consequences: string[]
  projectPhases: string[]
  contractors: OptionItem[]
  superApprovers?: OptionItem[]
}

/** One freehand mark drawn over an evidence photograph. */
export type AnnotationStroke = {
  /** A list of points in the canvas coordinate space. */
  points: Array<{ x: number; y: number }>
  color: string
  width: number
}

/** The annotation set stored with an evidence attachment. */
export type AnnotationValue = {
  strokes: AnnotationStroke[]
}

export type EvidenceAttachment = {
  id: string
  fileId: string
  purpose: string
  visibility: string
  createdAt?: string
  /** The freehand marks drawn over the photograph, when there are any. */
  annotations?: AnnotationValue | null
  file?: {
    id: string
    mimeType: string
    originalName?: string | null
    size?: number | null
  }
}

/**
 * Evidence submitted with one response revision.
 *
 * The cycle number tells the reader which submission the file belongs to, so
 * the original submission and a later revision never look alike.
 */
export type FindingResponseAttachment = {
  id: string
  lifecycleId: string
  cycleNumber: number
  fileId: string
  purpose: string
  visibility: string
  createdAt?: string
  annotations?: AnnotationValue | null
  file?: {
    id: string
    mimeType: string
    originalName?: string | null
    size?: number | null
  }
}

export type WorkflowEvent = {
  id: string
  action: string
  fromStatus?: string | null
  toStatus?: string | null
  comment?: string | null
  createdAt: string
  createdBy?: { id?: string; name?: string; email?: string }
}

export type TargetHistoryEntry = {
  id: string
  requestNumber: number
  status: string
  oldTargetDateTime: string
  newTargetDateTime: string
  reason: string
  decisionComment?: string | null
  requestedBy?: { name?: string } | null
  decidedBy?: { name?: string } | null
  decidedAt?: string | null
  createdAt: string
}

/**
 * One response revision submitted by the assigned contractor.
 *
 * Every revision is kept, so a Super Approver can tell the original submission from
 * the revision that followed a return.
 */
export type ResponseRevision = {
  id: string
  cycleNumber: number
  /** The position of this revision among the responses of the finding. */
  revisionNumber?: number
  status: string
  correctiveAction?: string | null
  preventiveAction?: string | null
  completionTime?: string | null
  supervisorSignature?: string | null
  investigationReportFileId?: string | null
  comment?: string | null
  submittedBy?: { id?: string; name?: string; email?: string } | null
  submittedAt: string
}

export type FindingComment = {
  id: string
  comment: string
  authorId: string
  createdAt: string
  author?: { id?: string; name?: string; email?: string }
}

export type FindingRecord = {
  id: string
  recordNumber: string
  status: string
  classification: "EXTERNAL" | "INTERNAL"
  assignmentMode: "DIRECT_CONTRACTOR" | "INTERNAL_POOL"
  organizationId: string
  projectId: string
  project?: { id: string; name: string }
  observerId: string
  observer?: { id?: string; name?: string; email?: string }
  /** The approver that dispatched the finding to the contractor. */
  approver?: { id?: string; name?: string } | null
  /**
   * The Super Approver that was explicitly assigned the closure authority.
   *
   * Without this assignment only the Initiator of the record may accept a
   * response and close the finding.
   */
  superApproverId?: string | null
  superApprover?: { id?: string; name?: string; email?: string } | null
  areaId: string
  area?: { id: string; name: string }
  place: string
  contractorId?: string | null
  contractor?: { id: string; name: string } | null
  supervisorAvailable?: boolean | null
  safetyOfficerAvailable?: boolean | null
  investigationRequired: boolean
  findingDateTime: string
  targetDateTime: string
  findingType: string
  categoryId: string
  category?: { id: string; name: string; type?: string } | null
  subcategoryId?: string | null
  subcategory?: { id: string; name: string } | null
  potentialConsequence: string
  consequenceExplanation?: string | null
  activity: string
  description: string
  immediateRectification?: string | null
  projectPhase: string
  environmentalCategoryId?: string | null
  environmentalCategory?: { id: string; name: string } | null
  submittedAt?: string | null
  closedAt?: string | null
  createdAt: string
  updatedAt?: string
  daysOpen?: number
  revisionNumber?: number
  lineageParentId?: string | null
  comments?: FindingComment[]
  workflowEvents?: WorkflowEvent[]
  targetHistory?: TargetHistoryEntry[]
  attachments?: EvidenceAttachment[]
  /** The evidence submitted with each response revision. */
  responseAttachments?: FindingResponseAttachment[]
  /** The response revisions submitted by the contractor. */
  responseRevisions?: ResponseRevision[]
}
