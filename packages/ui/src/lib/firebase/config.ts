import type { FirebaseOptions } from "firebase/app"

const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY
const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID

export const firebaseConfig: FirebaseOptions | null =
  apiKey && projectId && messagingSenderId && appId
    ? {
        apiKey,
        authDomain,
        projectId,
        storageBucket,
        messagingSenderId,
        appId,
      }
    : null

export const firebaseVapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY

export function isVapidKeyShapeValid(key: string): boolean {
  return /^B[A-Za-z0-9_-]{86}$/.test(key)
}
