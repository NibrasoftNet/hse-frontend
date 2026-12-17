import type { ReactNode } from "react"
import { Geist, JetBrains_Mono } from "next/font/google"

import "@workspace/ui/globals.css"
import { QueryProvider } from "@workspace/hse/query-provider"
import { AuthProvider } from "@workspace/hse/auth-context"
import { Toaster } from "@workspace/ui/components/toast"
import { Toaster as SonnerToaster } from "@workspace/ui/components/sonner"
import { FcmBootstrap } from "@workspace/ui/components/fcm-bootstrap"
import { cn } from "@workspace/ui/lib/utils"

const fontSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function ContractorRootLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontSans.variable,
        "font-mono",
        jetbrainsMono.variable
      )}
    >
      <body>
        <QueryProvider>
          <AuthProvider>
            <FcmBootstrap />
            {children}
            <Toaster />
            <SonnerToaster />
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  )
}
