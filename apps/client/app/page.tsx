"use client"

import Link from "next/link"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { DashboardLoading } from "@workspace/ui/components/dashboard-loading"
import { useAuth } from "@workspace/hse/auth-context"

function ClientHeroIllustration() {
  return (
    <svg
      aria-hidden="true"
      className="h-auto w-full"
      fill="none"
      focusable="false"
      viewBox="0 0 560 460"
    >
      <circle cx="280" cy="230" r="205" fill="var(--accent)" />
      <circle cx="280" cy="230" r="164" fill="var(--background)" />
      <rect
        x="89"
        y="77"
        width="382"
        height="306"
        rx="18"
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth="2"
      />
      <rect
        x="113"
        y="101"
        width="42"
        height="42"
        rx="10"
        fill="var(--primary)"
      />
      <path
        d="M126 122h16m-8-8v16"
        stroke="var(--primary-foreground)"
        strokeLinecap="round"
        strokeWidth="3"
      />
      <rect
        x="170"
        y="106"
        width="142"
        height="10"
        rx="5"
        fill="var(--foreground)"
        opacity=".8"
      />
      <rect
        x="170"
        y="125"
        width="94"
        height="7"
        rx="3.5"
        fill="var(--muted-foreground)"
        opacity=".45"
      />
      <rect x="113" y="166" width="334" height="1" fill="var(--border)" />
      <rect
        x="113"
        y="188"
        width="152"
        height="112"
        rx="12"
        fill="var(--muted)"
      />
      <path
        d="M137 269v-26l22-20 21 14 28-32 31 21"
        stroke="var(--primary)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="5"
      />
      <circle cx="159" cy="223" r="5" fill="var(--primary)" />
      <circle cx="208" cy="205" r="5" fill="var(--primary)" />
      <rect
        x="137"
        y="281"
        width="105"
        height="7"
        rx="3.5"
        fill="var(--muted-foreground)"
        opacity=".35"
      />
      <rect
        x="281"
        y="188"
        width="166"
        height="48"
        rx="10"
        fill="var(--muted)"
      />
      <circle cx="304" cy="212" r="9" fill="var(--primary)" opacity=".18" />
      <path
        d="m300 212 3 3 6-7"
        stroke="var(--primary)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <rect
        x="322"
        y="204"
        width="92"
        height="7"
        rx="3.5"
        fill="var(--foreground)"
        opacity=".65"
      />
      <rect
        x="322"
        y="217"
        width="65"
        height="5"
        rx="2.5"
        fill="var(--muted-foreground)"
        opacity=".35"
      />
      <rect
        x="281"
        y="250"
        width="166"
        height="50"
        rx="10"
        fill="var(--muted)"
      />
      <circle cx="304" cy="275" r="9" fill="var(--primary)" opacity=".18" />
      <path
        d="m300 275 3 3 6-7"
        stroke="var(--primary)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <rect
        x="322"
        y="267"
        width="91"
        height="7"
        rx="3.5"
        fill="var(--foreground)"
        opacity=".65"
      />
      <rect
        x="322"
        y="280"
        width="72"
        height="5"
        rx="2.5"
        fill="var(--muted-foreground)"
        opacity=".35"
      />
      <rect
        x="113"
        y="321"
        width="334"
        height="38"
        rx="9"
        fill="var(--accent)"
      />
      <rect
        x="132"
        y="336"
        width="112"
        height="7"
        rx="3.5"
        fill="var(--primary)"
        opacity=".65"
      />
      <rect
        x="378"
        y="331"
        width="48"
        height="18"
        rx="9"
        fill="var(--primary)"
      />
      <circle cx="398" cy="340" r="4" fill="var(--primary-foreground)" />
      <rect
        x="343"
        y="61"
        width="132"
        height="56"
        rx="12"
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth="2"
      />
      <circle cx="367" cy="89" r="12" fill="var(--primary)" opacity=".16" />
      <path
        d="m362 89 4 4 7-8"
        stroke="var(--primary)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.5"
      />
      <rect
        x="388"
        y="82"
        width="68"
        height="7"
        rx="3.5"
        fill="var(--foreground)"
        opacity=".7"
      />
      <rect
        x="388"
        y="95"
        width="48"
        height="5"
        rx="2.5"
        fill="var(--muted-foreground)"
        opacity=".4"
      />
    </svg>
  )
}

export default function ClientIndexPage() {
  const router = useRouter()
  const { session, organizations, roleResolved, isLoading } = useAuth()

  useEffect(() => {
    if (!session || !roleResolved) return
    const organizationId =
      session.session.activeOrganizationId ?? organizations[0]?.id
    if (organizationId) {
      router.replace(`/${organizationId}/dashboard/client`)
    }
  }, [organizations, router, roleResolved, session])

  if (isLoading || session) return <DashboardLoading />

  return (
    <main className="flex min-h-svh items-center overflow-hidden bg-background px-6 py-12 font-sans text-foreground sm:px-10">
      <section className="mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col items-start gap-7">
          <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
            HSE · Client workspace
          </p>
          <div className="flex flex-col gap-5">
            <h1 className="max-w-xl text-4xl leading-tight font-semibold tracking-tight sm:text-5xl lg:text-6xl">
              Safer work starts with a clearer picture.
            </h1>
            <p className="max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              A shared HSE workspace for client teams to record findings,
              coordinate follow-up, and keep safety actions moving across every
              project.
            </p>
          </div>
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-3 bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
            href="/sign-in"
          >
            Sign in to the client portal
            <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="mx-auto w-full max-w-xl lg:max-w-none">
          <ClientHeroIllustration />
        </div>
      </section>
    </main>
  )
}
