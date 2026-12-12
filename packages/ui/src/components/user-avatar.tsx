"use client"

import * as React from "react"
import { cn } from "cn"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import {
  profileLogoFileId,
  useProfileLogoUrl,
} from "@workspace/hse/profile-service"

/** The initials of a member, used when no logo is available. */
export function userInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U"
  )
}

type UserAvatarProps = {
  name: string
  /** The logo of the member: a plain URL or a stored file reference. */
  image?: string | null
  className?: string
}

/**
 * The avatar of a member.
 *
 * A logo that was uploaded to the platform file storage is private, so the
 * avatar asks the API for a short-lived link and shows it while it is valid.
 * A logo that is already a URL is shown directly.
 */
export function UserAvatar({ name, image, className }: UserAvatarProps) {
  const { data: link } = useProfileLogoUrl(image)
  const stored = Boolean(profileLogoFileId(image))
  const src = stored ? link?.url : (image ?? undefined)

  return (
    <Avatar className={className}>
      {src ? <AvatarImage src={src} alt={name} /> : null}
      <AvatarFallback>{userInitials(name)}</AvatarFallback>
    </Avatar>
  )
}
