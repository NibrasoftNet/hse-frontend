"use client"

import { useQuery } from "@tanstack/react-query"
import {
  notificationControllerListV1Options,
  notificationControllerMarkAllReadV1Mutation,
  notificationControllerMarkReadV1Mutation,
  notificationControllerRegisterDeviceTokenV1Mutation,
  notificationControllerRemoveDeviceTokenV1Mutation,
  notificationControllerUnreadCountV1Options,
} from "@workspace/api-client/tanstack"
import { requestHeaders, useScopedMutation } from "./mutation"
import "./api"

/**
 * The notification behind a recipient row.
 *
 * The endpoint loads the notification with its recipient row, so the list
 * carries both relations.
 */
export type NotificationMessage = {
  id: string
  type: string
  title: string
  body: string
  deepLink?: string | null
  findingId?: string | null
  createdAt?: string | Date
}

/** The row of the Notification Center of the signed-in user. */
export type NotificationRecipient = {
  id: string
  isRead: boolean
  readAt?: string | Date | null
  createdAt?: string | Date
  notification?: NotificationMessage | null
}

/** The page of the Notification Center. */
export type NotificationPage = {
  data: NotificationRecipient[]
  total: number
  page: number
  limit: number
  unread: number
}

/** The identifiers of the queries the Notification Center reads. */
export const NOTIFICATION_QUERY_IDS = {
  list: "notificationControllerListV1",
  unreadCount: "notificationControllerUnreadCountV1",
} as const

/**
 * The notifications of the signed-in user.
 *
 * The endpoint answers with the rows of the Notification Center, so the
 * generated contract describes the answer as unknown and the rows are read
 * through the shape of `NotificationPage`.
 */
export function useNotifications(page = 1, limit = 20) {
  return useQuery({
    ...notificationControllerListV1Options({
      query: { page, limit },
      headers: requestHeaders,
    }),
    select: (data) => {
      const answer = (data ?? {}) as Partial<NotificationPage>

      return {
        data: answer.data ?? [],
        total: answer.total ?? 0,
        page: answer.page ?? page,
        limit: answer.limit ?? limit,
        unread: answer.unread ?? 0,
      } satisfies NotificationPage
    },
  })
}

/** How many notifications of the signed-in user are still unread. */
export function useUnreadNotificationCount() {
  return useQuery({
    ...notificationControllerUnreadCountV1Options({ headers: requestHeaders }),
    select: (data) => {
      const answer = (data ?? {}) as { unread?: number }

      return answer.unread ?? 0
    },
  })
}

/** Marks one notification of the Notification Center as read. */
export function useMarkNotificationRead() {
  return useScopedMutation(
    notificationControllerMarkReadV1Mutation(),
    (body: { id: string }) => ({
      path: { id: body.id },
      headers: requestHeaders,
    }),
    [NOTIFICATION_QUERY_IDS.list, NOTIFICATION_QUERY_IDS.unreadCount]
  )
}

/** Marks every notification of the Notification Center as read. */
export function useMarkAllNotificationsRead() {
  return useScopedMutation(
    notificationControllerMarkAllReadV1Mutation(),
    () => ({
      headers: requestHeaders,
    }),
    [NOTIFICATION_QUERY_IDS.list, NOTIFICATION_QUERY_IDS.unreadCount]
  )
}

/** Registers or refreshes the signed-in user's browser FCM token. */
export function useRegisterNotificationDeviceToken() {
  return useScopedMutation(
    notificationControllerRegisterDeviceTokenV1Mutation(),
    (body: { token: string; platform: "WEB" }) => ({
      body,
      headers: requestHeaders,
    })
  )
}

/** Removes the signed-in user's browser FCM token. */
export function useRemoveNotificationDeviceToken() {
  return useScopedMutation(
    notificationControllerRemoveDeviceTokenV1Mutation(),
    (token: string) => ({
      path: { token },
      headers: requestHeaders,
    })
  )
}
