"use client"

import { Button } from "@workspace/ui/components/button"
import { Alert } from "@workspace/ui/components/alert"
import {
  BellRingingIcon,
  BellSlashIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react"
import { useAuth } from "@workspace/hse/auth-context"
import { cn } from "cn"
import useFcmToken from "../hooks/useFcmToken"

export function FcmBootstrap() {
  const { session } = useAuth()
  const {
    token,
    notificationPermissionStatus,
    isLoading,
    requestPermission,
    loadToken,
  } = useFcmToken(session?.user.id ?? null)

  if (
    !session ||
    notificationPermissionStatus === null ||
    notificationPermissionStatus === "unsupported" ||
    (notificationPermissionStatus === "granted" && (token || isLoading))
  ) {
    return null
  }

  const isConfigurationMissing = notificationPermissionStatus === "unconfigured"
  const isPermissionBlocked = notificationPermissionStatus === "denied"
  const isTokenSetupRetry = notificationPermissionStatus === "granted"
  const alertStyle = isConfigurationMissing
    ? {
        icon: WarningCircleIcon,
        alert: "border-chart-3/30 bg-chart-3/5",
        iconBackground: "bg-chart-3/10 text-chart-3",
      }
    : isPermissionBlocked
      ? {
          icon: BellSlashIcon,
          alert: "border-destructive/30 bg-destructive/5",
          iconBackground: "bg-destructive/10 text-destructive",
        }
      : {
          icon: BellRingingIcon,
          alert: "border-primary/30 bg-primary/5",
          iconBackground: "bg-primary/10 text-primary",
        }
  const AlertIcon = alertStyle.icon

  return (
    <aside
      aria-label="Push notification setup"
      className="fixed right-4 bottom-4 z-50 w-[min(24rem,calc(100vw-2rem))]"
    >
      <Alert
        role="status"
        aria-live="polite"
        className={cn(
          "flex items-start gap-3 p-4 text-left shadow-xl",
          alertStyle.alert
        )}
      >
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full",
            alertStyle.iconBackground
          )}
        >
          <AlertIcon className="size-5" weight="fill" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            HSE notifications
          </p>
          <p className="text-sm font-semibold text-foreground">
            {isConfigurationMissing
              ? "Push notifications are not configured"
              : isPermissionBlocked
                ? "Push notifications are blocked"
                : isTokenSetupRetry
                  ? "Finish setting up push notifications"
                  : "Enable push notifications"}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {isConfigurationMissing
              ? "Copy this app's .env.example to .env.local, add the Firebase Web App values and public VAPID key, then restart or rebuild the app."
              : isPermissionBlocked
                ? "Allow notifications for this site in your browser settings, then retry."
                : isTokenSetupRetry
                  ? "Your browser has not finished registering this device."
                  : "Select Enable to let your browser ask whether you want HSE push notifications."}
          </p>
          {!isConfigurationMissing && (
            <Button
              type="button"
              size="sm"
              className="mt-3"
              disabled={isLoading}
              onClick={() =>
                void (isTokenSetupRetry ? loadToken() : requestPermission())
              }
            >
              {isLoading
                ? "Enabling..."
                : isPermissionBlocked || isTokenSetupRetry
                  ? "Retry"
                  : "Enable"}
            </Button>
          )}
        </div>
      </Alert>
    </aside>
  )
}
