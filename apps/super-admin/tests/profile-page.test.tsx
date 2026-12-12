import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
  uploadLogo: vi.fn(),
}))

vi.mock("@workspace/hse/auth-context", () => ({
  useAuth: () => ({
    session: {
      user: {
        id: "user-1",
        name: "Ali Hassan",
        email: "ali.hassan@qafco.com",
        image: null,
      },
      session: { id: "session-1" },
    },
  }),
}))

vi.mock("@workspace/hse/profile-service", () => ({
  profileLogoFileId: () => undefined,
  profileLogoReference: (fileId: string) => `file:${fileId}`,
  useProfileLogoUrl: () => ({ data: undefined }),
  useUpdateProfileMutation: () => ({
    mutateAsync: mocks.updateProfile,
    isPending: false,
  }),
  useChangePasswordMutation: () => ({
    mutateAsync: mocks.changePassword,
    isPending: false,
  }),
  useUploadProfileLogoMutation: () => ({
    mutateAsync: mocks.uploadLogo,
    isPending: false,
  }),
}))

import { ProfilePage } from "@workspace/ui/components/profile/profile-page"

describe("ProfilePage", () => {
  beforeEach(() => {
    mocks.updateProfile.mockReset().mockResolvedValue(undefined)
    mocks.changePassword.mockReset().mockResolvedValue(undefined)
    mocks.uploadLogo.mockReset().mockResolvedValue({ id: "file-1" })
  })

  it("shows the name of the member and keeps the email address read-only", () => {
    render(<ProfilePage />)

    expect(screen.getByLabelText("Name")).toHaveValue("Ali Hassan")

    const email = screen.getByLabelText("Email")
    expect(email).toHaveValue("ali.hassan@qafco.com")
    expect(email).toHaveAttribute("readonly")
    expect(email).toBeDisabled()
  })

  it("offers an accessible dotted-area picker for the profile logo", () => {
    render(<ProfilePage />)

    const logoInput = screen.getByLabelText("Profile logo")
    expect(logoInput).toHaveAttribute("type", "file")
    expect(logoInput).toHaveAttribute("accept", "image/*")
    expect(
      screen.getByText("Click to upload a logo").closest("label")
    ).toHaveClass("border-dotted")
  })

  it("saves the name of the member", async () => {
    const user = userEvent.setup()
    render(<ProfilePage />)

    const name = screen.getByLabelText("Name")
    await user.clear(name)
    await user.type(name, "Ali R. Hassan")
    await user.click(screen.getByRole("button", { name: "Save changes" }))

    await waitFor(() => {
      expect(mocks.updateProfile).toHaveBeenCalledWith({
        name: "Ali R. Hassan",
        image: null,
      })
    })
  })

  it("refuses a new password that its confirmation does not match", async () => {
    const user = userEvent.setup()
    render(<ProfilePage />)

    await user.click(screen.getByRole("tab", { name: "Change password" }))
    await user.type(
      screen.getByLabelText("Current password"),
      "Current-password-1"
    )
    await user.type(screen.getByLabelText("New password"), "New-password-1")
    await user.type(
      screen.getByLabelText("Confirm new password"),
      "Another-password-1"
    )
    await user.click(screen.getByRole("button", { name: "Change password" }))

    expect(
      screen.getByText("The new password and its confirmation do not match.")
    ).toBeInTheDocument()
    expect(mocks.changePassword).not.toHaveBeenCalled()
  })

  it("changes the password of the member", async () => {
    const user = userEvent.setup()
    render(<ProfilePage />)

    await user.click(screen.getByRole("tab", { name: "Change password" }))
    await user.type(
      screen.getByLabelText("Current password"),
      "Current-password-1"
    )
    await user.type(screen.getByLabelText("New password"), "New-password-1")
    await user.type(
      screen.getByLabelText("Confirm new password"),
      "New-password-1"
    )
    await user.click(screen.getByRole("button", { name: "Change password" }))

    await waitFor(() => {
      expect(mocks.changePassword).toHaveBeenCalledWith({
        currentPassword: "Current-password-1",
        newPassword: "New-password-1",
      })
    })
  })
})
