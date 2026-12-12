"use client"

import type { Unsubscribe } from "firebase/messaging"
import { BellRingingIcon } from "@phosphor-icons/react"
import { usePathname, useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import {
  useRegisterNotificationDeviceToken,
  useRemoveNotificationDeviceToken,
} from "@workspace/hse/notifications-service"
import useNotificationTokenStore from "@workspace/ui/lib/notification-token-store"
import { getFcmToken, onForegroundMessage } from "../lib/firebase/messaging"
import {
  firebaseConfig,
  firebaseVapidKey,
  isVapidKeyShapeValid,
} from "../lib/firebase/config"

function hasFirebaseConfiguration(): boolean {
  return Boolean(
    firebaseConfig && firebaseVapidKey && isVapidKeyShapeValid(firebaseVapidKey)
  )
}

function notificationPath(
  link: string | undefined,
  pathname: string
): string | null {
  if (!link) return null

  try {
    const url = new URL(link, window.location.origin)
    if (url.origin !== window.location.origin) return null

    let path = url.pathname
    if (path.startsWith("/findings/")) {
      if (pathname.startsWith("/dashboard/")) {
        path = `/dashboard${path}`
      } else {
        const tenant = pathname.split("/").filter(Boolean)[0]
        if (tenant && tenant !== "findings") path = `/${tenant}${path}`
      }
    }

    return `${path}${url.search}${url.hash}`
  } catch {
    return null
  }
}

const useFcmToken = (userId: string | null) => {
  const router = useRouter()
  const pathname = usePathname()
  const [notificationPermissionStatus, setNotificationPermissionStatus] =
    useState<NotificationPermission | "unsupported" | "unconfigured" | null>(
      null
    )
  const [isLoading, setIsLoading] = useState(false)
  const { token, setToken } = useNotificationTokenStore()
  const isLoadingRef = useRef(false)
  const registeredToken = useRef<{ userId: string; token: string } | null>(null)
  const activeUserId = useRef(userId)
  const { mutateAsync: registerDeviceToken } =
    useRegisterNotificationDeviceToken()
  const { mutateAsync: removeDeviceToken } = useRemoveNotificationDeviceToken()

  const loadToken = useCallback(
    async (requestPermission = false): Promise<string | null> => {
      if (!userId || isLoadingRef.current) return null
      if (!("Notification" in window)) {
        setNotificationPermissionStatus("unsupported")
        return null
      }
      if (!hasFirebaseConfiguration()) {
        setNotificationPermissionStatus("unconfigured")
        return null
      }

      isLoadingRef.current = true
      setIsLoading(true)
      try {
        const permission = requestPermission
          ? await Notification.requestPermission()
          : Notification.permission
        setNotificationPermissionStatus(permission)
        if (permission !== "granted") return null

        const nextToken = await getFcmToken()
        if (!nextToken) throw new Error("Firebase returned an empty token.")

        const registration = registeredToken.current
        if (
          !registration ||
          registration.userId !== userId ||
          registration.token !== nextToken
        ) {
          await registerDeviceToken({ token: nextToken, platform: "WEB" })
          registeredToken.current = { userId, token: nextToken }
        }
        setToken(nextToken)
        return nextToken
      } catch (error) {
        console.error("Unable to set up push notifications.", error)
        toast.error(
          "Push notifications could not be enabled. Please try again."
        )
        return null
      } finally {
        isLoadingRef.current = false
        setIsLoading(false)
      }
    },
    [registerDeviceToken, setToken, userId]
  )

  useEffect(() => {
    const previousUserId = activeUserId.current
    activeUserId.current = userId

    if (!userId) {
      const previousToken = registeredToken.current?.token ?? token
      if (previousUserId && previousToken) {
        void removeDeviceToken(previousToken).catch((error: unknown) => {
          console.warn("Unable to remove the signed-out push token.", error)
        })
      }
      registeredToken.current = null
      setToken(null)
      setNotificationPermissionStatus(null)
      return
    }

    if (previousUserId !== userId) {
      registeredToken.current = null
      setToken(null)
    }
    if (!("Notification" in window)) {
      setNotificationPermissionStatus("unsupported")
      return
    }
    if (!hasFirebaseConfiguration()) {
      setNotificationPermissionStatus("unconfigured")
      return
    }

    setNotificationPermissionStatus(Notification.permission)
    if (Notification.permission === "granted") {
      void loadToken()
    }
  }, [loadToken, removeDeviceToken, setToken, token, userId])

  useEffect(() => {
    if (!token || notificationPermissionStatus !== "granted") return

    let cancelled = false
    let unsubscribe: Unsubscribe | undefined

    void onForegroundMessage((payload) => {
      if (Notification.permission !== "granted") return

      const title = payload.notification?.title ?? "HSE notification"
      const body = payload.notification?.body ?? "You have a new update."
      const link = notificationPath(
        payload.fcmOptions?.link ??
          payload.data?.deepLink ??
          payload.data?.link,
        pathname ?? "/"
      )
      const foregroundToastOptions = {
        description: body,
        icon: (
          <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BellRingingIcon
              className="size-5"
              weight="fill"
              aria-hidden="true"
            />
          </span>
        ),
        className: "border-l-4",
        style: {
          borderLeftColor: "var(--primary)",
          background:
            "color-mix(in srgb, var(--popover) 92%, var(--primary) 8%)",
        },
      }
      if (link) {
        toast.info(title, {
          ...foregroundToastOptions,
          action: {
            label: "Open",
            onClick: () => router.push(link),
          },
        })
      } else {
        toast.info(title, foregroundToastOptions)
      }

      const notification = new Notification(title, {
        body,
        icon: "/notification-icon.png",
        data: link ? { url: link } : undefined,
      })
      notification.onclick = (event) => {
        event.preventDefault()
        const target = notification.data?.url
        notification.close()
        if (target) {
          window.focus()
          router.push(target)
        }
      }
    })
      .then((listener) => {
        if (cancelled) {
          listener?.()
          return
        }
        unsubscribe = listener ?? undefined
      })
      .catch((error: unknown) => {
        console.error("Unable to listen for foreground push messages.", error)
      })

    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [notificationPermissionStatus, pathname, router, token])

  const requestPermission = useCallback(() => loadToken(true), [loadToken])

  return {
    token,
    setToken,
    notificationPermissionStatus,
    isLoading,
    requestPermission,
    loadToken,
  }
}

export default useFcmToken
