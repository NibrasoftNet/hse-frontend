import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import useFcmToken from "../../../packages/ui/src/hooks/useFcmToken"

const mocks = vi.hoisted(() => ({
  getFcmToken: vi.fn(),
  onForegroundMessage: vi.fn(),
  registerDeviceToken: vi.fn(),
  removeDeviceToken: vi.fn(),
  requestPermission: vi.fn(),
}))

class MockNotification {
  static permission: NotificationPermission = "default"
  static requestPermission = mocks.requestPermission
}

vi.mock("@workspace/hse/notifications-service", () => ({
  useRegisterNotificationDeviceToken: () => ({
    mutateAsync: mocks.registerDeviceToken,
  }),
  useRemoveNotificationDeviceToken: () => ({
    mutateAsync: mocks.removeDeviceToken,
  }),
}))

vi.mock("../../../packages/ui/src/lib/firebase/messaging", () => ({
  getFcmToken: mocks.getFcmToken,
  onForegroundMessage: mocks.onForegroundMessage,
}))

vi.mock("../../../packages/ui/src/lib/firebase/config", () => ({
  firebaseConfig: { projectId: "test-project" },
  firebaseVapidKey: "valid-vapid-key",
  isVapidKeyShapeValid: () => true,
}))

describe("useFcmToken enrollment", () => {
  beforeEach(() => {
    MockNotification.permission = "default"
    mocks.getFcmToken.mockReset().mockResolvedValue("fcm-device-token")
    mocks.onForegroundMessage.mockReset().mockResolvedValue(null)
    mocks.registerDeviceToken.mockReset().mockResolvedValue(undefined)
    mocks.removeDeviceToken.mockReset().mockResolvedValue(undefined)
    mocks.requestPermission.mockReset().mockImplementation(async () => {
      MockNotification.permission = "granted"
      return "granted"
    })
    vi.stubGlobal("Notification", MockNotification)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("requests permission and registers a token only after a user action", async () => {
    const { result } = renderHook(() => useFcmToken("approver-1"))

    expect(mocks.requestPermission).not.toHaveBeenCalled()
    expect(mocks.registerDeviceToken).not.toHaveBeenCalled()

    await act(async () => {
      await result.current.requestPermission()
    })

    expect(mocks.requestPermission).toHaveBeenCalledOnce()
    expect(mocks.registerDeviceToken).toHaveBeenCalledWith({
      token: "fcm-device-token",
      platform: "WEB",
    })
  })
})
