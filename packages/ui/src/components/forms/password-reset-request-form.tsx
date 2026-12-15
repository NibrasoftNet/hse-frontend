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
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

export function PasswordResetRequestForm() {
  const [email, setEmail] = useState("")
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string>()
  const [error, setError] = useState<string>()

  return (
    <Card className="w-full max-w-md border-border shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl">Reset your password</CardTitle>
        <CardDescription>
          Enter your email address and we’ll send you a password reset link if
          your account is active and verified.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={async (event) => {
            event.preventDefault()
            setPending(true)
            setMessage(undefined)
            setError(undefined)

            try {
              const { error: authError } =
                await authClient.requestPasswordReset({
                  email: email.trim(),
                  redirectTo: new URL(
                    "/reset-password",
                    window.location.origin
                  ).toString(),
                })
              if (authError) {
                throw new Error(authError.message)
              }
              setMessage(
                "If an active, verified account uses this email, a reset link will arrive shortly."
              )
            } catch {
              setError(
                "We could not submit your request. Please try again later."
              )
            } finally {
              setPending(false)
            }
          }}
        >
          {message ? (
            <Alert>
              <AlertTitle>Check your email</AlertTitle>
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          ) : null}
          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Request failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <div className="flex flex-col gap-2">
            <Label htmlFor="reset-email">Email address</Label>
            <Input
              id="reset-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={pending}
            />
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? "Sending link…" : "Send reset link"}
          </Button>
          <a
            className="text-center text-sm text-primary underline"
            href="/sign-in"
          >
            Back to sign in
          </a>
        </form>
      </CardContent>
    </Card>
  )
}
