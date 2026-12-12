"use client"

import { useParams, useRouter } from "next/navigation"
import { AuthorizedRoute } from "@workspace/ui/components/authorized-route"
import {
  FindingForm,
  toCreateFindingPayload,
} from "@workspace/ui/components/finding/finding-form"
import { useCreateFinding, useFindingFormOptions } from "@workspace/hse"
import { errorMessage, mutationError } from "@workspace/hse/api-errors"
import type { CreateFindingDto } from "@workspace/api-client"
import type { FindingFormValues } from "@workspace/hse/finding-types"
import { PERMISSIONS } from "@workspace/hse/permissions"
import { useAuth } from "@workspace/hse/auth-context"

export default function NewFindingPage() {
  const router = useRouter()
  const { clientId } = useParams<{ clientId: string }>()
  const findingsPath = `/${clientId}/findings`
  const { session } = useAuth()
  const {
    options,
    isLoading,
    error: optionsError,
  } = useFindingFormOptions(true)
  const findingOptions = {
    ...options,
    superApprovers: (options.superApprovers ?? []).filter(
      (member) => member.id !== session?.user?.id,
    ),
  }
  const createFinding = useCreateFinding()

  const handleSubmit = async (
    values: FindingFormValues,
    files: File[],
    asDraft: boolean
  ) => {
    const payload = {
      ...toCreateFindingPayload(values),
      asDraft,
    } as CreateFindingDto

    try {
      const finding = await createFinding.mutateAsync({ dto: payload, files })
      router.push(`${findingsPath}/${finding.id}`)
    } catch {
      // The mutation holds the message of the failure.
    }
  }

  return (
    <AuthorizedRoute
      title="Raise New Finding"
      permissions={PERMISSIONS.createFinding}
    >
      <div className="flex flex-col gap-6">
        {optionsError ? (
          <p role="alert" className="text-sm text-destructive">
            The reference data could not be loaded: {errorMessage(optionsError)}
          </p>
        ) : null}

        {isLoading ? (
          <p className="py-8 text-center text-muted-foreground">
            Loading the form…
          </p>
        ) : (
          <FindingForm
            options={findingOptions}
            mode="create"
            busy={createFinding.isPending}
            error={mutationError(
              createFinding,
              "The finding could not be saved."
            )}
            onSubmit={handleSubmit}
            onCancel={() => router.push(findingsPath)}
          />
        )}
      </div>
    </AuthorizedRoute>
  )
}
