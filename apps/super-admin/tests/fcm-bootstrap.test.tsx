import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { FcmBootstrap } from "@workspace/ui/components/fcm-bootstrap"

const mocks = vi.hoisted(() => ({
  loadToken: vi.fn(),
  requestPermission: vi.fn(),
  useAuth: vi.fn(),
  useFcmToken: vi.fn(),
}))

vi.mock("@workspace/hse/auth-context", () => ({
  useAuth: mocks.useAuth,
}))

vi.mock("../../../packages/ui/src/hooks/useFcmToken", () => ({
  default: mocks.useFcmToken,
}))

describe("FcmBootstrap", () => {
  beforeEach(() => {
    mocks.loadToken.mockReset().mockResolvedValue(null)
    mocks.requestPermission.mockReset().mockResolvedValue(null)
    mocks.useAuth.mockReturnValue({
      session: { user: { id: "approver-1" } },
    })
    mocks.useFcmToken.mockReturnValue({
      token: null,
      notificationPermissionStatus: "default",
      isLoading: false,
      requestPermission: mocks.requestPermission,
      loadToken: mocks.loadToken,
    })
  })

  it("exposes an enrollment action that requests permission on click", async () => {
    const user = userEvent.setup()
    render(<FcmBootstrap />)

    expect(screen.getByText("Enable push notifications")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveClass(
      "border-primary/30",
      "bg-primary/5"
    )
    expect(screen.getByRole("status").querySelector("svg")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Enable" }))

    expect(mocks.requestPermission).toHaveBeenCalledOnce()
  })

  it("offers retry guidance when the browser blocks notifications", () => {
    mocks.useFcmToken.mockReturnValue({
      token: null,
      notificationPermissionStatus: "denied",
      isLoading: false,
      requestPermission: mocks.requestPermission,
      loadToken: mocks.loadToken,
    })
    render(<FcmBootstrap />)

    expect(
      screen.getByText("Push notifications are blocked")
    ).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveClass(
      "border-destructive/30",
      "bg-destructive/5"
    )
    expect(screen.getByRole("status").querySelector("svg")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument()
  })

  it("keeps the setup alert hidden while restoring an already-granted token", () => {
    mocks.useFcmToken.mockReturnValue({
      token: null,
      notificationPermissionStatus: "granted",
      isLoading: true,
      requestPermission: mocks.requestPermission,
      loadToken: mocks.loadToken,
    })

    render(<FcmBootstrap />)

    expect(screen.queryByRole("status")).toBeNull()
  })

  it("explains when Firebase environment variables are missing", () => {
    mocks.useFcmToken.mockReturnValue({
      token: null,
      notificationPermissionStatus: "unconfigured",
      isLoading: false,
      requestPermission: mocks.requestPermission,
      loadToken: mocks.loadToken,
    })
    render(<FcmBootstrap />)

    expect(
      screen.getByText("Push notifications are not configured")
    ).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveClass(
      "border-chart-3/30",
      "bg-chart-3/5"
    )
    expect(screen.queryByRole("button", { name: "Enable" })).toBeNull()
  })
})
