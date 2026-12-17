"use client"

import { useParams } from "next/navigation"
import { AuthorizedRoute } from "@workspace/ui/components/authorized-route"
import { OperationsDashboard } from "@workspace/ui/components/dashboards/operations-dashboard"
import { PERMISSIONS } from "@workspace/hse/permissions"

export default function ContractorDashboardPage() {
  const { contractorId } = useParams<{ contractorId: string }>()

  return (
    <AuthorizedRoute
      title="Contractor Dashboard"
      description="Scoped operational metrics and findings awaiting your action."
      permissions={PERMISSIONS.contractorWorkspace}
    >
      <OperationsDashboard
        persona="contractor"
        basePath={`/${contractorId}`}
        queuePath={`/${contractorId}/queues`}
      />
    </AuthorizedRoute>
  )
}
