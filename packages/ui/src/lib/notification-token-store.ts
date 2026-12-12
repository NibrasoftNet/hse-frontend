import { useSyncExternalStore } from "react"

let token: string | null = null
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getToken(): string | null {
  return token
}

function setToken(nextToken: string | null): void {
  if (token === nextToken) return
  token = nextToken
  listeners.forEach((listener) => listener())
}

function useNotificationTokenStore() {
  const currentToken = useSyncExternalStore(subscribe, getToken, () => null)
  return { token: currentToken, setToken }
}

export default useNotificationTokenStore
