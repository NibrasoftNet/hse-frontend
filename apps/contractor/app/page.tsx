"use client"

import Link from "next/link"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { DashboardLoading } from "@workspace/ui/components/dashboard-loading"
import { useAuth } from "@workspace/hse/auth-context"

function ContractorHeroIllustration() {
  return (
    <svg
      aria-hidden="true"
      className="h-auto w-full"
      fill="none"
      focusable="false"
      viewBox="0 0 560 460"
    >
      <circle cx="280" cy="230" r="205" fill="var(--accent)" />
      <path
        d="M280 66 431 122v103c0 91-61 144-151 178-90-34-151-87-151-178V122L280 66Z"
        fill="var(--background)"
        stroke="var(--border)"
        strokeWidth="2"
      />
      <path
        d="M280 91 408 138v87c0 74-48 119-128 150-80-31-128-76-128-150v-87l128-47Z"
        fill="var(--muted)"
      />
      <path
        d="M223 206c0-31 25-57 57-57s57 26 57 57v15H223v-15Z"
        fill="var(--primary)"
      />
      <path
        d="M210 219h140c4 0 7 3 7 7v12c0 5-4 9-9 9H212c-5 0-9-4-9-9v-12c0-4 3-7 7-7Z"
        fill="var(--primary)"
      />
      <path
        d="M280 159v45m-48 1h96"
        stroke="var(--primary-foreground)"
        strokeLinecap="round"
        strokeWidth="5"
      />
      <path
        d="m249 266 21 21 43-47"
        stroke="var(--primary)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="12"
      />
      <rect
        x="71"
        y="127"
        width="150"
        height="73"
        rx="14"
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth="2"
      />
      <circle cx="99" cy="163" r="13" fill="var(--primary)" opacity=".16" />
      <path
        d="m93 163 4 4 8-9"
        stroke="var(--primary)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.5"
      />
      <rect
        x="121"
        y="154"
        width="76"
        height="7"
        rx="3.5"
        fill="var(--foreground)"
        opacity=".7"
      />
      <rect
        x="121"
        y="168"
        width="53"
        height="5"
        rx="2.5"
        fill="var(--muted-foreground)"
        opacity=".4"
      />
      <rect
        x="341"
        y="275"
        width="151"
        height="73"
        rx="14"
        fill="var(--card)"
        stroke="var(--border)"
        strokeWidth="2"
      />
      <circle cx="369" cy="311" r="13" fill="var(--primary)" opacity=".16" />
      <path
        d="m363 311 4 4 8-9"
        stroke="var(--primary)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.5"
      />
      <rect
        x="391"
        y="302"
        width="75"
        height="7"
        rx="3.5"
        fill="var(--foreground)"
        opacity=".7"
      />
      <rect
        x="391"
        y="316"
        width="55"
        height="5"
        rx="2.5"
        fill="var(--muted-foreground)"
        opacity=".4"
      />
      <circle cx="135" cy="290" r="6" fill="var(--primary)" opacity=".45" />
      <circle cx="433" cy="174" r="8" fill="var(--primary)" opacity=".35" />
      <path
        d="M136 291c31 15 47 20 70 17m150 14c35-13 51-31 67-56"
        stroke="var(--primary)"
        strokeDasharray="5 8"
        strokeLinecap="round"
        strokeOpacity=".45"
        strokeWidth="3"
      />
    </svg>
  )
}

export default function ContractorIndexPage() {
  const router = useRouter()
  const { session, organizations, roleResolved, isLoading } = useAuth()

  useEffect(() => {
    if (!session || !roleResolved) return
    const organizationId =
      session.session.activeOrganizationId ?? organizations[0]?.id
    if (organizationId) {
      router.replace(`/${organizationId}/analytics/contractor`)
    }
  }, [organizations, router, roleResolved, session])

  if (isLoading || session) return <DashboardLoading />

  return (
    <main className="flex min-h-svh items-center overflow-hidden bg-background px-6 py-12 font-sans text-foreground sm:px-10">
      <section className="mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col items-start gap-7">
          <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
            HSE · Contractor workspace
          </p>
          <div className="flex flex-col gap-5">
            <h1 className="max-w-xl text-4xl leading-tight font-semibold tracking-tight sm:text-5xl lg:text-6xl">
              Keep every safety action moving.
            </h1>
            <p className="max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              A focused workspace for contractor teams to review assigned
              findings, submit responses, and track closeout across their
              projects.
            </p>
          </div>
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-3 bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
            href="/sign-in"
          >
            Sign in to the contractor portal
            <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="mx-auto w-full max-w-xl lg:max-w-none">
          <ContractorHeroIllustration />
        </div>
      </section>
    </main>
  )
}
