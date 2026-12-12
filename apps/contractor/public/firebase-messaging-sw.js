importScripts(
  "https://www.gstatic.com/firebasejs/13.5.0/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/13.5.0/firebase-messaging-compat.js"
)

const firebaseConfig = JSON.parse(
  new URLSearchParams(self.location.search).get("firebaseConfig") || "{}"
)
firebase.initializeApp(firebaseConfig)

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "HSE notification"
  const body = payload.notification?.body || "You have a new update."
  const deepLink =
    payload.fcmOptions?.link || payload.data?.deepLink || payload.data?.link

  return self.registration.showNotification(title, {
    body,
    icon: payload.notification?.icon || "/notification-icon.png",
    image: payload.notification?.image || "/notification-image.png",
    data: { deepLink },
  })
})

function notificationTarget(deepLink, clientUrl) {
  let target
  try {
    target = new URL(deepLink || "/", self.location.origin)
  } catch {
    target = new URL("/", self.location.origin)
  }
  if (target.origin !== self.location.origin) {
    target = new URL("/", self.location.origin)
  }

  if (target.pathname.startsWith("/findings/") && clientUrl) {
    const currentPath = new URL(clientUrl).pathname
    if (currentPath.startsWith("/dashboard/")) {
      target.pathname = `/dashboard${target.pathname}`
    } else {
      const tenant = currentPath.split("/").filter(Boolean)[0]
      if (tenant && tenant !== "findings") {
        target.pathname = `/${tenant}${target.pathname}`
      }
    }
  }

  return target
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const openWindows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      })
      const client = openWindows[0]
      const target = notificationTarget(
        event.notification.data?.deepLink,
        client?.url
      )

      if (client) {
        await client.navigate(target.href)
        await client.focus()
      } else {
        await self.clients.openWindow(target.href)
      }
    })()
  )
})
