"use client"

import { useQuery } from "@tanstack/react-query"
import { findingsControllerListSuperApproversV1Options } from "@workspace/api-client/tanstack"
import { requestHeaders } from "./mutation"
import "./api"

/** A member that may become the Super Approver of a finding. */
export type SuperApproverCandidate = {
  id: string
  name: string
  email: string
}

/**
 * Loads the members that may become the Super Approver of a finding.
 *
 * The endpoint belongs to the workflow of the findings, so only the members
 * that may take an approval decision can read it. The list changes rarely, so
 * the query is cached for the lifetime of the session. Pass `enabled = false`
 * on a screen that does not offer the handover, so a plain Initiator never
 * sends a request its role does not grant.
 */
export function useSuperApproverCandidates(enabled = true) {
  return useQuery({
    ...findingsControllerListSuperApproversV1Options({
      headers: requestHeaders,
    }),
    staleTime: 5 * 60 * 1000,
    enabled,
  })
}
