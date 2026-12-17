import { AuthorizedRoute } from "@workspace/ui/components/authorized-route"
import { OperationsDashboard } from "@workspace/ui/components/dashboards/operations-dashboard"
import { PERMISSIONS } from "@workspace/hse/permissions"

export default function ClientPage() {
  return (
    <AuthorizedRoute
      title="Initiator / Approver dashboard"
      description="Raise, review and verify the findings of your organization."
      permissions={PERMISSIONS.clientWorkspace}
    >
      <OperationsDashboard
        persona="client"
        basePath="/dashboard"
        queuePath="/dashboard/queues"
      />
    </AuthorizedRoute>
  )
}
