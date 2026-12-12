"use client"

import { Skeleton } from "@workspace/ui/components/skeleton"

/**
 * The placeholder of a screen that waits for its data.
 *
 * The route guards and the landing pages show it while the session, the role,
 * or the records of the screen are still on their way.
 */
export function DashboardLoading() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <Skeleton key={index} className="h-28" />
      ))}
    </div>
  )
}
