import {
  getMessaging,
  getToken,
  isSupported,
  onMessage,
  type MessagePayload,
  type Messaging,
  type Unsubscribe,
} from "firebase/messaging"
import { getFirebaseApp } from "./client"
import {
  firebaseConfig,
  firebaseVapidKey,
  isVapidKeyShapeValid,
} from "./config"

let cachedMessaging: Messaging | null = null
let serviceWorkerReady: Promise<ServiceWorkerRegistration | null> | null = null

async function getSupportedMessaging(): Promise<Messaging | null> {
  if (
    typeof window === "undefined" ||
    !window.isSecureContext ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !firebaseConfig ||
    !firebaseVapidKey ||
    !isVapidKeyShapeValid(firebaseVapidKey) ||
    !(await isSupported())
  ) {
    return null
  }

  const app = getFirebaseApp()
  if (!app) return null
  cachedMessaging ??= getMessaging(app)
  return cachedMessaging
}

async function getServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !firebaseConfig
  ) {
    return null
  }

  serviceWorkerReady ??= (async () => {
    const url = new URL("/firebase-messaging-sw.js", window.location.origin)
    url.searchParams.set("firebaseConfig", JSON.stringify(firebaseConfig))
    await navigator.serviceWorker.register(url.toString(), { scope: "/" })
    return navigator.serviceWorker.ready
  })().catch((error: unknown) => {
    serviceWorkerReady = null
    throw error
  })

  return serviceWorkerReady
}

export async function getFcmToken(): Promise<string | null> {
  if (!firebaseVapidKey || !isVapidKeyShapeValid(firebaseVapidKey)) {
    return null
  }

  const [messaging, serviceWorkerRegistration] = await Promise.all([
    getSupportedMessaging(),
    getServiceWorkerRegistration(),
  ])
  if (!messaging || !serviceWorkerRegistration) return null

  return getToken(messaging, {
    vapidKey: firebaseVapidKey,
    serviceWorkerRegistration,
  })
}

export async function onForegroundMessage(
  callback: (payload: MessagePayload) => void
): Promise<Unsubscribe | null> {
  const messaging = await getSupportedMessaging()
  return messaging ? onMessage(messaging, callback) : null
}
