import { AuthorizedRoute } from "@workspace/ui/components/authorized-route"
import { OperationsDashboard } from "@workspace/ui/components/dashboards/operations-dashboard"
import { PERMISSIONS } from "@workspace/hse/permissions"

export default function ContractorDashboardPage() {
  return (
    <AuthorizedRoute
      title="Contractor dashboard"
      description="Track your assigned findings and respond to the records that need action."
      permissions={PERMISSIONS.contractorWorkspace}
    >
      <OperationsDashboard
        persona="contractor"
        basePath="/dashboard"
        queuePath="/dashboard/queues/contractor"
      />
    </AuthorizedRoute>
  )
}
