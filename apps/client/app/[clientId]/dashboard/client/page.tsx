"use client"

import { useParams } from "next/navigation"
import { AuthorizedRoute } from "@workspace/ui/components/authorized-route"
import { OperationsDashboard } from "@workspace/ui/components/dashboards/operations-dashboard"
import { PERMISSIONS } from "@workspace/hse/permissions"

export default function ClientDashboardPage() {
  const { clientId } = useParams<{ clientId: string }>()

  return (
    <AuthorizedRoute
      title="Client Dashboard"
      description="Scoped operational metrics, distributions, and your next actions."
      permissions={PERMISSIONS.clientWorkspace}
    >
      <OperationsDashboard
        persona="client"
        basePath={`/${clientId}`}
        queuePath={`/${clientId}/queues`}
      />
    </AuthorizedRoute>
  )
}
