import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const authMock = vi.hoisted(() => ({
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
}))

vi.mock("@workspace/hse/auth-client", () => ({ authClient: authMock }))

import { PasswordResetForm } from "@workspace/ui/components/forms/password-reset-form"
import { PasswordResetRequestForm } from "@workspace/ui/components/forms/password-reset-request-form"

describe("password reset forms", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authMock.requestPasswordReset.mockResolvedValue({ data: {}, error: null })
    authMock.resetPassword.mockResolvedValue({ data: {}, error: null })
  })

  it("requests a reset link with a callback to the current app", async () => {
    const user = userEvent.setup()
    render(<PasswordResetRequestForm />)

    await user.type(screen.getByLabelText("Email address"), "user@example.com")
    await user.click(screen.getByRole("button", { name: "Send reset link" }))

    await waitFor(() => {
      expect(authMock.requestPasswordReset).toHaveBeenCalledWith({
        email: "user@example.com",
        redirectTo: expect.stringMatching(/\/reset-password$/),
      })
    })
    expect(
      await screen.findByText(/If an active, verified account/)
    ).toBeInTheDocument()
  })

  it("rejects mismatched passwords without sending them to the backend", async () => {
    const user = userEvent.setup()
    render(<PasswordResetForm token="reset-token" />)

    await user.type(screen.getByLabelText("New password"), "Password123!")
    await user.type(
      screen.getByLabelText("Confirm new password"),
      "Different123!"
    )
    await user.click(screen.getByRole("button", { name: "Reset password" }))

    expect(
      await screen.findByText("The passwords do not match.")
    ).toBeInTheDocument()
    expect(authMock.resetPassword).not.toHaveBeenCalled()
  })

  it("resets the password with the email token", async () => {
    const user = userEvent.setup()
    render(<PasswordResetForm token="reset-token" />)

    await user.type(screen.getByLabelText("New password"), "Password123!")
    await user.type(
      screen.getByLabelText("Confirm new password"),
      "Password123!"
    )
    await user.click(screen.getByRole("button", { name: "Reset password" }))

    await waitFor(() => {
      expect(authMock.resetPassword).toHaveBeenCalledWith({
        newPassword: "Password123!",
        token: "reset-token",
      })
    })
    expect(
      await screen.findByText(/Your password has been reset/)
    ).toBeInTheDocument()
  })

  it("shows the password requirements before a reset", () => {
    render(<PasswordResetForm token="reset-token" />)

    expect(
      screen.getByText(
        /8–128 characters.*uppercase.*lowercase.*special character/i
      )
    ).toBeInTheDocument()
  })

  it("shows a recovery link when the email token is invalid", () => {
    render(<PasswordResetForm invalidLink />)

    expect(
      screen.getByRole("link", { name: "Request another link" })
    ).toHaveAttribute("href", "/forgot-password")
  })
})
