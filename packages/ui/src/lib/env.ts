import { createEnv } from "@t3-oss/env-nextjs"
import { z } from "zod"

const optionalFirebaseValue = z.string().min(1).optional()
const optionalUrl = z.string().url().optional()

export const env = createEnv({
  client: {
    NEXT_PUBLIC_API_URL: optionalUrl,
    NEXT_PUBLIC_BETTER_AUTH_URL: optionalUrl,
    NEXT_PUBLIC_CLIENT_URL: optionalUrl,
    NEXT_PUBLIC_SUPER_ADMIN_URL: optionalUrl,
    NEXT_PUBLIC_CONTRACTOR_URL: optionalUrl,
    NEXT_PUBLIC_FIREBASE_API_KEY: optionalFirebaseValue,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: optionalFirebaseValue,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: optionalFirebaseValue,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: optionalFirebaseValue,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: optionalFirebaseValue,
    NEXT_PUBLIC_FIREBASE_APP_ID: optionalFirebaseValue,
    NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID: optionalFirebaseValue,
    NEXT_PUBLIC_FIREBASE_VAPID_KEY: z
      .string()
      .regex(
        /^B[A-Za-z0-9_-]{86}$/,
        "Expected a Firebase Web Push public VAPID key"
      )
      .optional(),
  },
  runtimeEnv: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_BETTER_AUTH_URL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
    NEXT_PUBLIC_CLIENT_URL: process.env.NEXT_PUBLIC_CLIENT_URL,
    NEXT_PUBLIC_SUPER_ADMIN_URL: process.env.NEXT_PUBLIC_SUPER_ADMIN_URL,
    NEXT_PUBLIC_CONTRACTOR_URL: process.env.NEXT_PUBLIC_CONTRACTOR_URL,
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID:
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET:
      process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID:
      process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
    NEXT_PUBLIC_FIREBASE_VAPID_KEY: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
  },
  emptyStringAsUndefined: true,
})
