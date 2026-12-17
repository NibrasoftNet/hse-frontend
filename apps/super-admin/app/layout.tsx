import { Geist, JetBrains_Mono } from "next/font/google"

import "@workspace/ui/globals.css"
import { cn } from "@workspace/ui/lib/utils"
import { ThemeProvider } from "@workspace/ui/lib/theme-provider"
import { Toaster } from "@workspace/ui/components/toast"
import { Toaster as SonnerToaster } from "@workspace/ui/components/sonner"
import { FcmBootstrap } from "@workspace/ui/components/fcm-bootstrap"
import QueryProvider from "@workspace/hse/query-provider"
import { AuthProvider } from "@workspace/hse/auth-context"

const fontSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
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
        <ThemeProvider>
          <QueryProvider>
            <AuthProvider>
              <FcmBootstrap />
              {children}
              <Toaster />
              <SonnerToaster />
            </AuthProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
