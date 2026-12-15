import { PasswordResetForm } from "@workspace/ui/components/forms/password-reset-form"

type SearchParams = Record<string, string | string[] | undefined>

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const token = Array.isArray(params.token) ? params.token[0] : params.token
  const error = Array.isArray(params.error) ? params.error[0] : params.error

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted p-6">
      <PasswordResetForm
        token={token}
        invalidLink={error === "INVALID_TOKEN"}
      />
    </main>
  )
}
