"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { BellIcon, CheckCircleIcon } from "@phosphor-icons/react"

import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "@workspace/hse/notifications-service"
import { errorMessage } from "@workspace/hse/api-errors"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Skeleton } from "@workspace/ui/components/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { toast } from "@workspace/ui/components/toast"

export type NotificationCenterProps = {
  /**
   * The route of the workspace the notifications belong to.
   *
   * Some notifications already include the tenant segment, so it is only
   * added to workspace-relative links.
   */
  basePath?: string
}

/** The readable moment of a notification. */
function formatMoment(value: string | Date | undefined) {
  if (!value) return "—"

  const date = value instanceof Date ? value : new Date(value)

  if (Number.isNaN(date.getTime())) return "—"

  return date.toLocaleString()
}

function notificationHref(basePath: string, deepLink: string): string {
  const link = deepLink.startsWith("/") ? deepLink : `/${deepLink}`
  const tenantPath = `/${basePath.split("/").filter(Boolean).join("/")}`

  if (
    tenantPath === "/" ||
    link === tenantPath ||
    link.startsWith(`${tenantPath}/`)
  ) {
    return link
  }

  return `${tenantPath}${link}`
}

/**
 * The Notification Center of the signed-in user.
 *
 * The screen lists the notifications of the member, marks them as read, and
 * follows the link of a notification to the record it belongs to.
 */
export function NotificationCenter({ basePath = "" }: NotificationCenterProps) {
  const router = useRouter()
  const [page, setPage] = useState(1)
  const { data, isLoading, error } = useNotifications(page)
  const markRead = useMarkNotificationRead()
  const markAllRead = useMarkAllNotificationsRead()

  const rows = data?.data ?? []
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / (data?.limit ?? 20)))

  const openNotification = async (id: string, deepLink?: string | null) => {
    if (!deepLink) return

    try {
      await markRead.mutateAsync({ id })
      router.push(notificationHref(basePath, deepLink))
    } catch (failure) {
      toast.error(
        "The notification could not be opened.",
        errorMessage(failure, "The request failed.")
      )
    }
  }

  const markEveryNotificationRead = async () => {
    try {
      await markAllRead.mutateAsync()
      toast.success("Every notification is marked as read.")
    } catch (failure) {
      toast.error(
        "The notifications could not be marked as read.",
        errorMessage(failure, "The request failed.")
      )
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h1">Notifications</CardTitle>
        <CardDescription>
          {data?.unread
            ? `${data.unread} of ${data.total} notifications are still unread.`
            : `Every one of the ${data?.total ?? 0} notifications is read.`}
        </CardDescription>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={markAllRead.isPending || !data?.unread}
          onClick={markEveryNotificationRead}
        >
          <CheckCircleIcon aria-hidden="true" />
          Mark all as read
        </Button>
      </CardHeader>
      <CardContent>
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {errorMessage(error, "Unable to load the notifications.")}
          </p>
        ) : null}

        {isLoading ? (
          <div className="grid gap-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : null}

        {!isLoading && rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <BellIcon aria-hidden="true" className="text-muted-foreground size-8" />
            <p className="text-sm font-medium">No notifications yet</p>
            <p className="text-muted-foreground text-xs">
              The workflow tells you here when a record needs your attention.
            </p>
          </div>
        ) : null}

        {rows.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Notification</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Received</TableHead>
                <TableHead>State</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <span className="font-medium">{row.notification?.title}</span>
                      <span className="text-muted-foreground text-xs">
                        {row.notification?.body}
                      </span>
                      {row.notification?.deepLink ? (
                        <button
                          type="button"
                          className="w-fit text-xs underline"
                          disabled={markRead.isPending}
                          onClick={() =>
                            openNotification(row.id, row.notification?.deepLink)
                          }
                        >
                          Open the record
                        </button>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {row.notification?.type ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {formatMoment(row.createdAt ?? row.notification?.createdAt)}
                  </TableCell>
                  <TableCell>
                    {row.isRead ? (
                      <Badge variant="outline">Read</Badge>
                    ) : (
                      <Badge>Unread</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}

        {totalPages > 1 ? (
          <div className="flex items-center justify-end gap-2 pt-4">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Previous
            </Button>
            <span className="text-muted-foreground text-xs">
              Page {page} of {totalPages}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
