import { DashboardCard } from '@workspace/ui/components/dashboard-card';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import { PERMISSIONS } from '@workspace/hse/permissions';

export default function ContractorDashboardPage() {
  return (
    <AuthorizedRoute title="Contractor dashboard" permissions={PERMISSIONS.contractorWorkspace}>
      <div className="grid gap-4 md:grid-cols-3">
        <DashboardCard title="Awaiting my action" value="Queue" description="Respond to findings assigned to your company." />
        <DashboardCard title="Returned to me" value="Queue" description="Revise and resubmit returned responses." />
        <DashboardCard title="Pending verification" value="Queue" description="Track responses awaiting QAFCO verification." />
      </div>
    </AuthorizedRoute>
  );
}
