"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { AuthorizedRoute } from "@workspace/ui/components/authorized-route"
import {
  FindingForm,
  toCreateFindingPayload,
  toFindingFormValues,
} from "@workspace/ui/components/finding/finding-form"
import type { FindingFormValues } from "@workspace/hse/finding-types"
import {
  useFinding,
  useFindingActions,
  useFindingFormOptions,
} from "@workspace/hse"
import { toFindingRecord } from "@workspace/hse/finding-adapter"
import { errorMessage, mutationError } from "@workspace/hse/api-errors"
import type { UpdateFindingDto } from "@workspace/api-client"
import { PERMISSIONS } from "@workspace/hse/permissions"
import { useAuth } from "@workspace/hse/auth-context"

export default function EditFindingPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const router = useRouter()
  const { session } = useAuth()
  const { options, isLoading: optionsLoading } = useFindingFormOptions(true)
  const findingOptions = {
    ...options,
    superApprovers: (options.superApprovers ?? []).filter(
      (member) => member.id !== session?.user?.id,
    ),
  }
  const { data: finding, isLoading, error: loadError } = useFinding(id)
  const actions = useFindingActions(id)

  // The record changed while the form was open. The stored copy wins so the
  // user never overwrites a newer value with an older one.
  const staleVersion =
    mutationError(actions.update, "")?.toLowerCase().includes("changed") ??
    false

  const handleSubmit = async (
    values: FindingFormValues,
    _files: File[],
    asDraft: boolean
  ) => {
    const payload = {
      ...toCreateFindingPayload(values),
      asDraft,
    } as UpdateFindingDto

    try {
      await actions.update.mutateAsync(payload)

      if (!asDraft) {
        await actions.submit.mutateAsync({ comment: undefined })
      }

      router.push(`/dashboard/findings/${id}`)
    } catch {
      // The mutation holds the message of the failure.
    }
  }

  const editable = finding?.status === "DRAFT" || finding?.status === "RETURNED"

  return (
    <AuthorizedRoute
      title={`Edit finding ${finding?.recordNumber ?? ""}`}
      permissions={PERMISSIONS.editFinding}
    >
      <div className="flex flex-col gap-6">
        {loadError ? (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage(loadError, "The finding could not be loaded.")}
          </p>
        ) : null}

        {isLoading || optionsLoading || !finding ? (
          <p className="py-8 text-center text-muted-foreground">
            Loading the finding…
          </p>
        ) : !editable ? (
          <p className="text-sm text-muted-foreground">
            This finding can no longer be edited because its status is{" "}
            {finding.status}. Only drafts and findings returned for correction
            can be edited.
          </p>
        ) : (
          <FindingForm
            options={findingOptions}
            mode="edit"
            requireSuperApproverReason={finding.status !== "DRAFT"}
            initialValues={toFindingFormValues(toFindingRecord(finding))}
            busy={actions.update.isPending || actions.submit.isPending}
            error={mutationError(
              actions.update,
              "The finding could not be saved."
            )}
            staleVersion={staleVersion}
            onRefresh={() => router.refresh()}
            onSubmit={handleSubmit}
            onCancel={() => router.push(`/dashboard/findings/${id}`)}
          />
        )}
      </div>
    </AuthorizedRoute>
  )
}
