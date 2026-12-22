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
      className="h-auto w-full overflow-visible"
      fill="none"
      focusable="false"
      viewBox="0 0 560 460"
    >
      <defs>
        <radialGradient id="client-hero-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.22" />
          <stop offset="55%" stopColor="var(--accent)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="client-hero-panel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--card)" />
          <stop offset="100%" stopColor="var(--accent)" />
        </linearGradient>
        <linearGradient id="client-hero-primary" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--primary)" />
          <stop offset="100%" stopColor="var(--accent-foreground)" />
        </linearGradient>
        <linearGradient id="client-hero-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--primary)" />
          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.38" />
        </linearGradient>
        <linearGradient id="client-hero-platform" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--card)" />
          <stop offset="100%" stopColor="var(--muted)" />
        </linearGradient>
        <linearGradient id="client-hero-sheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="white" stopOpacity="0" />
          <stop offset="50%" stopColor="white" stopOpacity="0.55" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="client-hero-card-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="0.34" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <pattern
          id="client-hero-dots"
          width="22"
          height="22"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1.25" fill="var(--border)" />
        </pattern>
        <clipPath id="client-hero-panel-clip">
          <rect x="116" y="82" width="330" height="236" rx="24" />
        </clipPath>
        <filter
          id="client-hero-shadow"
          x="-30%"
          y="-30%"
          width="160%"
          height="180%"
        >
          <feDropShadow
            dx="0"
            dy="16"
            stdDeviation="16"
            floodColor="#0b1b33"
            floodOpacity="0.16"
          />
        </filter>
        <filter
          id="client-hero-shadow-sm"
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
        fill="url(#client-hero-halo)"
        rx="246"
        ry="214"
      />
      <ellipse
        cx="280"
        cy="232"
        fill="url(#client-hero-dots)"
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
        fill="url(#client-hero-platform)"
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
        stroke="var(--primary)"
        strokeDasharray="6 10"
        strokeOpacity="0.22"
        strokeWidth="2"
      />

      <g transform="rotate(-4 280 212)">
        <g className="hero-float">
          <rect
            x="130"
            y="98"
            width="330"
            height="236"
            rx="26"
            fill="var(--primary)"
            opacity="0.18"
          />
          <rect
            x="116"
            y="82"
            width="330"
            height="236"
            rx="24"
            fill="url(#client-hero-panel)"
            filter="url(#client-hero-shadow)"
            stroke="var(--border)"
            strokeWidth="1.5"
          />
          <g clipPath="url(#client-hero-panel-clip)">
            <rect
              x="110"
              y="40"
              width="360"
              height="110"
              rx="24"
              fill="url(#client-hero-card-gloss)"
            />
            <rect
              className="hero-sheen"
              x="140"
              y="52"
              width="78"
              height="300"
              fill="url(#client-hero-sheen)"
            />
          </g>

          <rect
            x="140"
            y="106"
            width="46"
            height="46"
            rx="13"
            fill="url(#client-hero-primary)"
            filter="url(#client-hero-shadow-sm)"
          />
          <path
            d="M163 119v20m-10-10h20"
            stroke="var(--primary-foreground)"
            strokeLinecap="round"
            strokeWidth="3.5"
          />
          <rect
            x="200"
            y="116"
            width="150"
            height="9"
            rx="4.5"
            fill="var(--foreground)"
            opacity="0.72"
          />
          <rect
            x="200"
            y="134"
            width="104"
            height="6"
            rx="3"
            fill="var(--muted-foreground)"
            opacity="0.42"
          />
          <rect
            x="366"
            y="114"
            width="64"
            height="24"
            rx="12"
            fill="var(--card)"
            stroke="var(--border)"
          />
          <circle cx="380" cy="126" r="4" fill="var(--chart-2)" />
          <rect
            x="390"
            y="123"
            width="28"
            height="5"
            rx="2.5"
            fill="var(--foreground)"
            opacity="0.6"
          />
          <path d="M140 168h282" stroke="var(--border)" />

          <circle cx="188" cy="226" r="46" fill="var(--card)" opacity="0.7" />
          <circle
            cx="188"
            cy="226"
            r="38"
            stroke="var(--muted)"
            strokeWidth="10"
          />
          <circle
            cx="188"
            cy="226"
            r="38"
            stroke="url(#client-hero-primary)"
            strokeDasharray="178 61"
            strokeLinecap="round"
            strokeWidth="10"
            transform="rotate(-90 188 226)"
          />
          <circle cx="188" cy="226" r="25" fill="var(--accent)" />
          <path
            d="m178 226 7 7 13-15"
            stroke="var(--primary)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3.5"
          />
          <circle cx="220" cy="254" r="12" fill="var(--chart-2)" />
          <path
            d="m214 254 4 4 8-9"
            stroke="var(--primary-foreground)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
          />

          <rect
            x="248"
            y="186"
            width="170"
            height="112"
            rx="16"
            fill="var(--card)"
            opacity="0.65"
            stroke="var(--border)"
            strokeOpacity="0.7"
          />
          <path
            d="M262 214h142M262 238h142M262 262h142"
            stroke="var(--border)"
            strokeDasharray="3 5"
            strokeOpacity="0.7"
          />

          <g className="hero-bar" style={{ animationDelay: "-0.3s" }}>
            <rect
              x="261"
              y="245"
              width="20"
              height="38"
              rx="6"
              fill="var(--primary)"
              opacity="0.16"
            />
            <rect
              x="258"
              y="242"
              width="20"
              height="38"
              rx="6"
              fill="url(#client-hero-bar)"
            />
            <rect
              x="262"
              y="246"
              width="12"
              height="4"
              rx="2"
              fill="var(--primary-foreground)"
              opacity="0.55"
            />
          </g>
          <g className="hero-bar" style={{ animationDelay: "-1.1s" }}>
            <rect
              x="293"
              y="225"
              width="20"
              height="58"
              rx="6"
              fill="var(--primary)"
              opacity="0.16"
            />
            <rect
              x="290"
              y="222"
              width="20"
              height="58"
              rx="6"
              fill="url(#client-hero-bar)"
            />
            <rect
              x="294"
              y="226"
              width="12"
              height="4"
              rx="2"
              fill="var(--primary-foreground)"
              opacity="0.55"
            />
          </g>
          <g className="hero-bar" style={{ animationDelay: "-1.9s" }}>
            <rect
              x="325"
              y="237"
              width="20"
              height="46"
              rx="6"
              fill="var(--primary)"
              opacity="0.16"
            />
            <rect
              x="322"
              y="234"
              width="20"
              height="46"
              rx="6"
              fill="url(#client-hero-bar)"
            />
            <rect
              x="326"
              y="238"
              width="12"
              height="4"
              rx="2"
              fill="var(--primary-foreground)"
              opacity="0.55"
            />
          </g>
          <g className="hero-bar" style={{ animationDelay: "-2.7s" }}>
            <rect
              x="357"
              y="205"
              width="20"
              height="78"
              rx="6"
              fill="var(--primary)"
              opacity="0.16"
            />
            <rect
              x="354"
              y="202"
              width="20"
              height="78"
              rx="6"
              fill="url(#client-hero-bar)"
            />
            <rect
              x="358"
              y="206"
              width="12"
              height="4"
              rx="2"
              fill="var(--primary-foreground)"
              opacity="0.55"
            />
          </g>
          <g className="hero-bar" style={{ animationDelay: "-0.7s" }}>
            <rect
              x="389"
              y="219"
              width="20"
              height="64"
              rx="6"
              fill="var(--primary)"
              opacity="0.16"
            />
            <rect
              x="386"
              y="216"
              width="20"
              height="64"
              rx="6"
              fill="url(#client-hero-bar)"
            />
            <rect
              x="390"
              y="220"
              width="12"
              height="4"
              rx="2"
              fill="var(--primary-foreground)"
              opacity="0.55"
            />
          </g>
          <path
            className="hero-dash"
            d="M268 230c18-12 28-4 44-16 18-14 32 0 46-16 14-12 28 2 40-6"
            stroke="var(--chart-2)"
            strokeDasharray="4 6"
            strokeLinecap="round"
            strokeWidth="2.5"
          />
          <circle cx="398" cy="192" r="4" fill="var(--chart-2)" />
          <path d="M258 281h148" stroke="var(--border)" />
        </g>
      </g>

      <path
        className="hero-dash"
        d="M204 170c30 10 46 16 68 22"
        stroke="var(--primary)"
        strokeDasharray="5 7"
        strokeLinecap="round"
        strokeOpacity="0.32"
        strokeWidth="2"
      />
      <path
        className="hero-dash"
        d="M382 286c-28-6-42-12-62-20"
        stroke="var(--primary)"
        strokeDasharray="5 7"
        strokeLinecap="round"
        strokeOpacity="0.32"
        strokeWidth="2"
      />
      <path
        className="hero-dash"
        d="M448 142c-18 10-28 22-44 34"
        stroke="var(--primary)"
        strokeDasharray="5 7"
        strokeLinecap="round"
        strokeOpacity="0.26"
        strokeWidth="2"
      />

      <g transform="translate(38 132) rotate(-5)">
        <g className="hero-float-soft" style={{ animationDelay: "-1.2s" }}>
          <rect
            x="5"
            y="7"
            width="156"
            height="68"
            rx="17"
            fill="var(--primary)"
            opacity="0.16"
          />
          <rect
            width="156"
            height="68"
            rx="17"
            fill="var(--card)"
            filter="url(#client-hero-shadow-sm)"
            stroke="var(--border)"
            strokeWidth="1.5"
          />
          <circle cx="32" cy="34" r="15" fill="var(--chart-2)" fillOpacity="0.16" />
          <path
            d="m25 34 5 5 9-11"
            stroke="var(--chart-2)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
          <rect
            x="56"
            y="24"
            width="74"
            height="7"
            rx="3.5"
            fill="var(--foreground)"
            opacity="0.72"
          />
          <rect
            x="56"
            y="38"
            width="52"
            height="5"
            rx="2.5"
            fill="var(--muted-foreground)"
            opacity="0.42"
          />
        </g>
      </g>

      <g transform="translate(438 104) rotate(8)">
        <g className="hero-float" style={{ animationDelay: "-2.6s" }}>
          <circle
            className="hero-ping"
            r="40"
            stroke="var(--primary)"
            strokeWidth="2"
          />
          <circle
            r="34"
            fill="var(--card)"
            filter="url(#client-hero-shadow-sm)"
            stroke="var(--border)"
            strokeWidth="1.5"
          />
          <circle r="24" fill="url(#client-hero-primary)" />
          <path
            d="m-10 0 7 7 13-15"
            stroke="var(--primary-foreground)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="4"
          />
        </g>
      </g>

      <g transform="translate(372 282) rotate(5)">
        <g className="hero-float-soft" style={{ animationDelay: "-3.4s" }}>
          <rect
            x="5"
            y="7"
            width="148"
            height="66"
            rx="17"
            fill="var(--primary)"
            opacity="0.14"
          />
          <rect
            width="148"
            height="66"
            rx="17"
            fill="var(--card)"
            filter="url(#client-hero-shadow-sm)"
            stroke="var(--border)"
            strokeWidth="1.5"
          />
          <rect
            x="16"
            y="16"
            width="34"
            height="34"
            rx="11"
            fill="var(--accent)"
          />
          <path
            d="m26 33 5 5 9-11"
            stroke="var(--primary)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
          <rect
            x="60"
            y="20"
            width="66"
            height="7"
            rx="3.5"
            fill="var(--foreground)"
            opacity="0.7"
          />
          <rect
            x="60"
            y="34"
            width="44"
            height="5"
            rx="2.5"
            fill="var(--muted-foreground)"
            opacity="0.4"
          />
          <rect
            x="16"
            y="50"
            width="112"
            height="5"
            rx="2.5"
            fill="var(--muted)"
          />
          <rect
            x="16"
            y="50"
            width="74"
            height="5"
            rx="2.5"
            fill="var(--primary)"
          />
        </g>
      </g>

      <g transform="translate(90 300) rotate(-12)">
        <g className="hero-float" style={{ animationDelay: "-4s" }}>
          <rect
            x="-17"
            y="-17"
            width="34"
            height="34"
            rx="10"
            fill="url(#client-hero-primary)"
            filter="url(#client-hero-shadow-sm)"
          />
          <path
            d="M0-7v14M-7 0h14"
            stroke="var(--primary-foreground)"
            strokeLinecap="round"
            strokeWidth="3"
          />
        </g>
      </g>

      <g className="hero-drift" style={{ animationDelay: "-2s" }}>
        <circle cx="126" cy="116" r="8" fill="var(--chart-2)" fillOpacity="0.75" />
        <circle cx="482" cy="236" r="6" fill="var(--primary)" fillOpacity="0.5" />
        <circle cx="332" cy="64" r="7" fill="var(--primary)" fillOpacity="0.35" />
        <circle cx="68" cy="236" r="4" fill="var(--chart-2)" fillOpacity="0.5" />
      </g>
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
