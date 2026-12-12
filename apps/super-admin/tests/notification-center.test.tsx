import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { NotificationCenter } from "@workspace/ui/components/notification-center"
import { push } from "./doubles/next-navigation"

const mocks = vi.hoisted(() => ({
  deepLink: "/client-1/findings/finding-1",
  markRead: vi.fn().mockResolvedValue(undefined),
  markAllRead: vi.fn().mockResolvedValue(undefined),
}))

vi.mock("@workspace/hse/notifications-service", () => ({
  useMarkAllNotificationsRead: () => ({
    isPending: false,
    mutateAsync: mocks.markAllRead,
  }),
  useMarkNotificationRead: () => ({
    isPending: false,
    mutateAsync: mocks.markRead,
  }),
  useNotifications: () => ({
    data: {
      data: [
        {
          id: "recipient-1",
          isRead: false,
          notification: {
            id: "notification-1",
            type: "FINDING_PENDING_APPROVAL",
            title: "Finding pending approval",
            body: "A finding is waiting for approval.",
            deepLink: mocks.deepLink,
          },
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
      unread: 1,
    },
    isLoading: false,
    error: null,
  }),
}))

describe("NotificationCenter", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.deepLink = "/client-1/findings/finding-1"
  })

  it("does not repeat the tenant segment in an already scoped deep link", async () => {
    const user = userEvent.setup()
    render(<NotificationCenter basePath="/client-1" />)

    await user.click(screen.getByRole("button", { name: "Open the record" }))

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/client-1/findings/finding-1")
    )
  })

  it("adds the tenant segment to workspace-relative deep links", async () => {
    mocks.deepLink = "/findings/finding-1"
    const user = userEvent.setup()
    render(<NotificationCenter basePath="/client-1" />)

    await user.click(screen.getByRole("button", { name: "Open the record" }))

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/client-1/findings/finding-1")
    )
  })
})
