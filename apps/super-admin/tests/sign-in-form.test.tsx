import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { SignInForm } from "@workspace/ui/components/forms/sign-in-form"

describe("SignInForm", () => {
  it("submits the email and password", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<SignInForm onSubmit={onSubmit} />)

    await user.type(screen.getByLabelText("Email address"), "user@example.com")
    await user.type(screen.getByLabelText("Password"), "Password123!")
    await user.click(screen.getByRole("button", { name: "Show password" }))
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text")
    await user.click(screen.getByRole("button", { name: "Hide password" }))
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "type",
      "password"
    )
    await user.click(screen.getByRole("button", { name: "Sign in" }))

    expect(onSubmit).toHaveBeenCalledWith("user@example.com", "Password123!")
  })

  it("shows a server error and disables the form while pending", () => {
    render(
      <SignInForm onSubmit={vi.fn()} pending error="Account deactivated" />
    )

    expect(screen.getByRole("alert")).toHaveTextContent("Account deactivated")
    expect(screen.getByLabelText("Email address")).toBeDisabled()
    expect(screen.getByLabelText("Password")).toBeDisabled()
    expect(screen.getByRole("button", { name: "Signing in…" })).toBeDisabled()
  })

  it("links to password recovery", () => {
    render(<SignInForm onSubmit={vi.fn()} />)

    expect(
      screen.getByRole("link", { name: "Forgot password?" })
    ).toHaveAttribute("href", "/forgot-password")
  })
})
