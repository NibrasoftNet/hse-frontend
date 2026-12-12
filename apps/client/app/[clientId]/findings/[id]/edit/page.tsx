"use client"

import { useParams, useRouter } from "next/navigation"
import { AuthorizedRoute } from "@workspace/ui/components/authorized-route"
import {
  FindingForm,
  toCreateFindingPayload,
  toFindingFormValues,
} from "@workspace/ui/components/finding/finding-form"
import {
  useFinding,
  useFindingActions,
  useFindingFormOptions,
} from "@workspace/hse"
import { useAuth } from "@workspace/hse/auth-context"
import { toFindingRecord } from "@workspace/hse/finding-adapter"
import { errorMessage, mutationError } from "@workspace/hse/api-errors"
import type { UpdateFindingDto } from "@workspace/api-client"
import type { FindingFormValues } from "@workspace/hse/finding-types"
import { PERMISSIONS } from "@workspace/hse/permissions"

export default function EditClientFindingPage() {
  const params = useParams<{ clientId: string; id: string }>()
  const router = useRouter()
  const findingsPath = `/${params.clientId}/findings`
  const { options, isLoading: optionsLoading } = useFindingFormOptions(true)
  const { data: finding, isLoading, error: loadError } = useFinding(params.id)
  const { session } = useAuth()
  const actions = useFindingActions(params.id)
  const findingOptions = {
    ...options,
    superApprovers: (options.superApprovers ?? []).filter(
      (member) => member.id !== session?.user?.id,
    ),
  }

  const handleSubmit = async (
    values: FindingFormValues,
    _files: File[],
    asDraft: boolean,
  ) => {
    const payload = { ...toCreateFindingPayload(values), asDraft } as UpdateFindingDto
    try {
      await actions.update.mutateAsync(payload)
      if (!asDraft) await actions.submit.mutateAsync({})
      router.push(`${findingsPath}/${params.id}`)
    } catch {
      // The mutation state displays the request error in the form.
    }
  }

  const editable = Boolean(
    finding &&
      session?.user?.id &&
      finding.observerId === session.user.id &&
      (finding.status === "DRAFT" || finding.status === "RETURNED"),
  )

  return (
    <AuthorizedRoute title="Edit finding" permissions={PERMISSIONS.editFinding}>
      <div className="flex flex-col gap-6">
        {loadError ? (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage(loadError, "The finding could not be loaded.")}
          </p>
        ) : null}
        {isLoading || optionsLoading || !finding ? (
          <p className="py-8 text-center text-muted-foreground">Loading the finding…</p>
        ) : !editable ? (
          <p className="text-sm text-muted-foreground">
            Only the Issuer can edit a draft or returned finding.
          </p>
        ) : (
          <FindingForm
            options={findingOptions}
            mode="edit"
            requireSuperApproverReason={finding.status !== "DRAFT"}
            initialValues={toFindingFormValues(toFindingRecord(finding))}
            busy={actions.update.isPending || actions.submit.isPending}
            error={mutationError(actions.update, "The finding could not be saved.")}
            onSubmit={handleSubmit}
            onCancel={() => router.push(`${findingsPath}/${params.id}`)}
          />
        )}
      </div>
    </AuthorizedRoute>
  )
}
