"use client"

import { useState } from "react"
import { authClient } from "@workspace/hse/auth-client"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Label } from "@workspace/ui/components/label"
import {
  PasswordInput,
  PasswordRequirements,
} from "@workspace/ui/components/forms/password-input"

export function PasswordResetForm({
  token,
  invalidLink = false,
}: {
  token?: string
  invalidLink?: boolean
}) {
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string>()
  const [error, setError] = useState<string>()

  return (
    <Card className="w-full max-w-md border-border shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl">Choose a new password</CardTitle>
        <CardDescription>
          Enter and confirm a new password for your QAFCO HSE account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {message ? (
          <div className="flex flex-col gap-4">
            <Alert>
              <AlertTitle>Password updated</AlertTitle>
              <AlertDescription>{message}</AlertDescription>
            </Alert>
            <a
              className="text-center text-sm text-primary underline"
              href="/sign-in"
            >
              Continue to sign in
            </a>
          </div>
        ) : invalidLink || !token ? (
          <div className="flex flex-col gap-4">
            <Alert variant="destructive">
              <AlertTitle>Reset link is invalid or expired</AlertTitle>
              <AlertDescription>
                Request a new reset link to continue.
              </AlertDescription>
            </Alert>
            <a
              className="text-center text-sm text-primary underline"
              href="/forgot-password"
            >
              Request another link
            </a>
          </div>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={async (event) => {
              event.preventDefault()
              setError(undefined)
              if (password !== confirmPassword) {
                setError("The passwords do not match.")
                return
              }

              setPending(true)
              try {
                const { error: authError } = await authClient.resetPassword({
                  newPassword: password,
                  token,
                })
                if (authError) {
                  throw new Error(authError.message)
                }
                setMessage(
                  "Your password has been reset. You can now sign in with it."
                )
              } catch {
                setError(
                  "The password could not be reset. The link may have expired; request a new one and try again."
                )
              } finally {
                setPending(false)
              }
            }}
          >
            {error ? (
              <Alert variant="destructive">
                <AlertTitle>Password reset failed</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-password">New password</Label>
              <PasswordInput
                id="new-password"
                name="newPassword"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={pending}
              />
              <PasswordRequirements />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <PasswordInput
                id="confirm-password"
                name="confirmPassword"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                disabled={pending}
              />
            </div>
            <Button type="submit" disabled={pending}>
              {pending ? "Updating password…" : "Reset password"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
