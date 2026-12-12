"use client"

import * as React from "react"
import { CheckIcon } from "@phosphor-icons/react"
import { cn } from "cn"

export type WizardStep = {
  id: string
  title: string
  description?: string
}

type WizardProps = {
  steps: WizardStep[]
  /** The zero-based index of the step that is open. */
  current: number
  /** Opens a step the member has already completed. */
  onStepChange?: (index: number) => void
  /** Steps that carry a validation error, marked in the header. */
  invalidSteps?: number[]
  children: React.ReactNode
  className?: string
}

/**
 * The shared multi-step shell of the long forms.
 *
 * The component only owns the progress header: the caller keeps the values,
 * decides which steps are valid, and renders the content of the open step.
 * A member may reopen a completed step but never jump ahead of the current
 * one, so a later step can rely on the values of the earlier steps.
 */
export function Wizard({
  steps,
  current,
  onStepChange,
  invalidSteps = [],
  children,
  className,
}: WizardProps) {
  const total = steps.length
  const progress = total === 0 ? 0 : Math.round(((current + 1) / total) * 100)

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <nav aria-label="Form progress" className="flex flex-col gap-3">
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => {
            const complete = index < current
            const active = index === current
            const invalid = invalidSteps.includes(index)
            const reachable = Boolean(onStepChange) && index <= current

            return (
              <li key={step.id}>
                <button
                  type="button"
                  disabled={!reachable}
                  aria-current={active ? "step" : undefined}
                  onClick={() => onStepChange?.(index)}
                  className={cn(
                    "flex w-full items-start gap-3 border p-3 text-left transition-colors",
                    active && "border-primary bg-primary/5",
                    complete && "border-border bg-muted/40",
                    !active && !complete && "border-border",
                    reachable && "cursor-pointer hover:bg-muted/60",
                    !reachable && "cursor-default",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                      active && "border-primary bg-primary text-primary-foreground",
                      complete && "border-primary bg-primary/10 text-primary",
                      invalid && !active && "border-destructive text-destructive",
                    )}
                  >
                    {complete ? <CheckIcon className="size-3.5" /> : index + 1}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium">{step.title}</span>
                    {step.description ? (
                      <span className="text-muted-foreground text-xs">
                        {step.description}
                      </span>
                    ) : null}
                    {invalid ? (
                      <span className="text-destructive text-xs">
                        Needs attention
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <div
          role="progressbar"
          aria-label={`Step ${current + 1} of ${total}`}
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={current + 1}
          className="bg-muted h-1.5 w-full overflow-hidden"
        >
          <div
            className="bg-primary h-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </nav>
      <div className="flex flex-col gap-6">{children}</div>
    </div>
  )
}
