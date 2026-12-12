"use client"

import { useAuth } from "@workspace/hse/auth-context"
import useFcmToken from "../hooks/useFcmToken"

export function FcmBootstrap() {
  const { session } = useAuth()
  useFcmToken(session?.user.id ?? null)

  return null
}
