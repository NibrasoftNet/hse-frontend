"use client"

import { Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { errorMessage } from "@workspace/hse/api-errors"
import { useAuth } from "@workspace/hse/auth-context"
import { useInvitationPreviewQuery } from "@workspace/hse/auth-service"
import { SignUpForm } from "@workspace/ui/components/forms/sign-up-form"
import { Skeleton } from "@workspace/ui/components/skeleton"

function AcceptInvitationContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get("token") ?? ""
  const { acceptInvitation, isLoading } = useAuth()
  const invitationQuery = useInvitationPreviewQuery(token)

  if (!token) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-muted p-6">
        <p>Add your invitation token to the URL to activate your account.</p>
      </main>
    )
  }

  if (invitationQuery.isLoading) {
    return <Skeleton className="h-96 w-full max-w-md" />
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted p-6">
      <SignUpForm
        token={token}
        invitation={invitationQuery.data}
        pending={isLoading}
        error={
          invitationQuery.error
            ? errorMessage(invitationQuery.error)
            : undefined
        }
        onSubmit={async (input) => {
          await acceptInvitation(input)
          router.replace("/sign-in")
        }}
      />
    </main>
  )
}

export function AcceptInvitationPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full max-w-md" />}>
      <AcceptInvitationContent />
    </Suspense>
  )
}
