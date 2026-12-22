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
      className="h-auto w-full overflow-visible"
      fill="none"
      focusable="false"
      viewBox="0 0 560 460"
    >
      <defs>
        <radialGradient id="contractor-hero-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.22" />
          <stop offset="55%" stopColor="var(--accent)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="contractor-hero-shield" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--primary)" />
          <stop offset="100%" stopColor="var(--accent-foreground)" />
        </linearGradient>
        <linearGradient id="contractor-hero-side" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.72" />
          <stop offset="100%" stopColor="var(--accent-foreground)" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient
          id="contractor-hero-shield-gloss"
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop offset="0%" stopColor="white" stopOpacity="0.3" />
          <stop offset="55%" stopColor="white" stopOpacity="0.04" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="contractor-hero-sheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="white" stopOpacity="0" />
          <stop offset="50%" stopColor="white" stopOpacity="0.55" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="contractor-hero-platform" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--card)" />
          <stop offset="100%" stopColor="var(--muted)" />
        </linearGradient>
        <pattern
          id="contractor-hero-dots"
          width="22"
          height="22"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1.25" fill="var(--border)" />
        </pattern>
        <clipPath id="contractor-hero-shield-clip">
          <path d="M280 84C320 101 359 111 396 116V214C396 281 348 330 280 356C212 330 164 281 164 214V116C201 111 240 101 280 84Z" />
        </clipPath>
        <filter
          id="contractor-hero-shadow"
          x="-35%"
          y="-30%"
          width="170%"
          height="180%"
        >
          <feDropShadow
            dx="0"
            dy="16"
            stdDeviation="16"
            floodColor="#0b1b33"
            floodOpacity="0.18"
          />
        </filter>
        <filter
          id="contractor-hero-shadow-sm"
          x="-40%"
          y="-40%"
          width="180%"
          height="200%"
        >
          <feDropShadow
            dx="0"
            dy="8"
            stdDeviation="9"
            floodColor="#0b1b33"
            floodOpacity="0.14"
          />
        </filter>
      </defs>

      <ellipse
        className="hero-breathe"
        cx="280"
        cy="232"
        fill="url(#contractor-hero-halo)"
        rx="246"
        ry="214"
      />
      <ellipse
        cx="280"
        cy="232"
        fill="url(#contractor-hero-dots)"
        opacity="0.55"
        rx="220"
        ry="196"
      />

      <g className="hero-orbit">
        <ellipse
          cx="280"
          cy="232"
          rx="244"
          ry="92"
          stroke="var(--primary)"
          strokeDasharray="3 10"
          strokeOpacity="0.2"
          strokeWidth="1.5"
        />
        <circle cx="524" cy="232" r="4.5" fill="var(--primary)" />
      </g>
      <g className="hero-orbit-reverse">
        <ellipse
          cx="280"
          cy="232"
          rx="210"
          ry="158"
          stroke="var(--border)"
          strokeDasharray="2 11"
          strokeWidth="1.5"
        />
        <circle cx="70" cy="232" r="4" fill="var(--primary)" fillOpacity="0.7" />
      </g>

      <ellipse
        cx="280"
        cy="414"
        fill="var(--foreground)"
        opacity="0.07"
        rx="198"
        ry="30"
      />
      <path
        d="M70 392 280 440 490 392v14L280 454 70 406Z"
        fill="var(--border)"
      />
      <path
        d="M280 346 490 392 280 438 70 392Z"
        fill="url(#contractor-hero-platform)"
        stroke="var(--border)"
        strokeWidth="1.5"
      />
      <path
        d="M280 356 462 392 280 428 98 392Z"
        fill="var(--primary)"
        opacity="0.06"
      />
      <ellipse
        cx="280"
        cy="392"
        rx="148"
        ry="32"
        stroke="var(--chart-2)"
        strokeDasharray="6 10"
        strokeOpacity="0.28"
        strokeWidth="2"
      />
      <ellipse
        cx="288"
        cy="372"
        fill="var(--foreground)"
        opacity="0.12"
        rx="108"
        ry="22"
      />

      <circle
        className="hero-pulse-scale"
        cx="280"
        cy="224"
        r="142"
        stroke="var(--primary)"
        strokeDasharray="4 10"
        strokeOpacity="0.26"
        strokeWidth="2"
      />

      <g className="hero-float">
        <path
          d="M280 84C320 101 359 111 396 116V214C396 281 348 330 280 356C212 330 164 281 164 214V116C201 111 240 101 280 84Z"
          transform="translate(16 18)"
          fill="var(--accent-foreground)"
          opacity="0.24"
        />
        <path
          d="M280 84C320 101 359 111 396 116V214C396 281 348 330 280 356C212 330 164 281 164 214V116C201 111 240 101 280 84Z"
          transform="translate(9 10)"
          fill="url(#contractor-hero-side)"
        />
        <path
          d="M280 84C320 101 359 111 396 116V214C396 281 348 330 280 356C212 330 164 281 164 214V116C201 111 240 101 280 84Z"
          transform="translate(4 5)"
          fill="var(--primary)"
          opacity="0.82"
        />
        <path
          d="M280 84C320 101 359 111 396 116V214C396 281 348 330 280 356C212 330 164 281 164 214V116C201 111 240 101 280 84Z"
          fill="url(#contractor-hero-shield)"
          filter="url(#contractor-hero-shadow)"
          stroke="var(--primary-foreground)"
          strokeOpacity="0.32"
          strokeWidth="1.5"
        />
        <g clipPath="url(#contractor-hero-shield-clip)">
          <rect
            x="160"
            y="70"
            width="250"
            height="300"
            fill="url(#contractor-hero-shield-gloss)"
          />
          <path
            d="M150 112 280 76 410 112v44c-70-24-150-12-214 42l-46 28Z"
            fill="white"
            opacity="0.14"
          />
          <rect
            className="hero-sheen"
            x="180"
            y="60"
            width="70"
            height="310"
            fill="url(#contractor-hero-sheen)"
          />
        </g>
        <path
          d="M280 100c35 15 69 24 101 28v86c0 58-49 111-101 134-52-23-101-76-101-134v-86c32-4 66-13 101-28Z"
          fill="none"
          stroke="var(--primary-foreground)"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />

        <path
          d="M220 218 265 263 347 169"
          stroke="var(--accent-foreground)"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="26"
          opacity="0.4"
          transform="translate(5 7)"
        />
        <path
          d="M214 212 262 260 350 162"
          stroke="var(--primary-foreground)"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="26"
        />
        <path
          d="M220 206 262 248 342 158"
          stroke="white"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.3"
          strokeWidth="5"
        />
      </g>

      <path
        className="hero-dash"
        d="M190 168c32 8 48 16 66 24"
        stroke="var(--primary)"
        strokeDasharray="5 7"
        strokeLinecap="round"
        strokeOpacity="0.32"
        strokeWidth="2"
      />
      <path
        className="hero-dash"
        d="M372 294c-24-6-38-14-56-24"
        stroke="var(--primary)"
        strokeDasharray="5 7"
        strokeLinecap="round"
        strokeOpacity="0.32"
        strokeWidth="2"
      />
      <path
        className="hero-dash"
        d="M420 146c-18 14-30 26-44 38"
        stroke="var(--chart-2)"
        strokeDasharray="5 7"
        strokeLinecap="round"
        strokeOpacity="0.42"
        strokeWidth="2"
      />

      <g transform="translate(28 138) rotate(-5)">
        <g className="hero-float-soft" style={{ animationDelay: "-0.8s" }}>
          <rect
            x="5"
            y="7"
            width="160"
            height="70"
            rx="18"
            fill="var(--primary)"
            opacity="0.15"
          />
          <rect
            width="160"
            height="70"
            rx="18"
            fill="var(--card)"
            filter="url(#contractor-hero-shadow-sm)"
            stroke="var(--border)"
            strokeWidth="1.5"
          />
          <circle cx="33" cy="35" r="16" fill="var(--chart-2)" fillOpacity="0.18" />
          <path
            d="m26 35 5 5 9-11"
            stroke="var(--chart-2)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
          <rect
            x="58"
            y="21"
            width="78"
            height="7"
            rx="3.5"
            fill="var(--foreground)"
            opacity="0.72"
          />
          <rect
            x="58"
            y="35"
            width="54"
            height="5"
            rx="2.5"
            fill="var(--muted-foreground)"
            opacity="0.42"
          />
          <rect
            x="58"
            y="49"
            width="76"
            height="5"
            rx="2.5"
            fill="var(--muted)"
          />
          <rect
            x="58"
            y="49"
            width="48"
            height="5"
            rx="2.5"
            fill="var(--chart-2)"
          />
        </g>
      </g>

      <g transform="translate(366 286) rotate(4)">
        <g className="hero-float-soft" style={{ animationDelay: "-3s" }}>
          <rect
            x="5"
            y="7"
            width="158"
            height="68"
            rx="18"
            fill="var(--primary)"
            opacity="0.15"
          />
          <rect
            width="158"
            height="68"
            rx="18"
            fill="var(--card)"
            filter="url(#contractor-hero-shadow-sm)"
            stroke="var(--border)"
            strokeWidth="1.5"
          />
          <rect
            x="14"
            y="16"
            width="36"
            height="36"
            rx="11"
            fill="var(--accent)"
          />
          <path
            d="m24 34 5 5 9-11"
            stroke="var(--primary)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
          <rect
            x="60"
            y="20"
            width="72"
            height="7"
            rx="3.5"
            fill="var(--foreground)"
            opacity="0.7"
          />
          <rect
            x="60"
            y="34"
            width="48"
            height="5"
            rx="2.5"
            fill="var(--muted-foreground)"
            opacity="0.4"
          />
          <rect
            x="60"
            y="49"
            width="80"
            height="5"
            rx="2.5"
            fill="var(--muted)"
          />
          <rect
            x="60"
            y="49"
            width="54"
            height="5"
            rx="2.5"
            fill="var(--primary)"
          />
        </g>
      </g>

      <g transform="translate(446 118) rotate(6)">
        <g className="hero-float" style={{ animationDelay: "-2.4s" }}>
          <circle
            className="hero-ping"
            r="38"
            stroke="var(--chart-2)"
            strokeWidth="2"
          />
          <circle
            r="32"
            fill="var(--card)"
            filter="url(#contractor-hero-shadow-sm)"
            stroke="var(--border)"
            strokeWidth="1.5"
          />
          <circle r="22" fill="var(--chart-2)" fillOpacity="0.18" />
          <path
            d="M0-11v11l8 5"
            stroke="var(--chart-2)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3.5"
          />
        </g>
      </g>

      <g transform="translate(92 322) rotate(-10)">
        <g className="hero-float-soft" style={{ animationDelay: "-3.6s" }}>
          <path
            d="M0-21 18-10.5 18 10.5 0 21-18 10.5-18-10.5Z"
            transform="translate(4 5)"
            fill="var(--primary)"
            opacity="0.18"
          />
          <path
            d="M0-21 18-10.5 18 10.5 0 21-18 10.5-18-10.5Z"
            fill="url(#contractor-hero-shield)"
            filter="url(#contractor-hero-shadow-sm)"
          />
          <path
            d="m-7 0 5 5 9-11"
            stroke="var(--primary-foreground)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
        </g>
      </g>

      <g className="hero-drift" style={{ animationDelay: "-1.4s" }}>
        <circle cx="126" cy="240" r="7" fill="var(--primary)" fillOpacity="0.42" />
        <circle cx="472" cy="232" r="6" fill="var(--chart-2)" fillOpacity="0.65" />
        <circle cx="338" cy="64" r="7" fill="var(--primary)" fillOpacity="0.35" />
        <circle cx="70" cy="302" r="4" fill="var(--chart-2)" fillOpacity="0.55" />
      </g>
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
