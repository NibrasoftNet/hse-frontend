import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app"
import { firebaseConfig } from "./config"

let cachedApp: FirebaseApp | null = null

export function getFirebaseApp(): FirebaseApp | null {
  if (!firebaseConfig) return null
  if (cachedApp) return cachedApp

  cachedApp = getApps().some(({ name }) => name === "[DEFAULT]")
    ? getApp()
    : initializeApp(firebaseConfig)

  return cachedApp
}
