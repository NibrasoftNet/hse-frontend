import Link from 'next/link';
import { Button } from '@workspace/ui/components/button';
import { DashboardCard } from '@workspace/ui/components/dashboard-card';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import { PERMISSIONS } from '@workspace/hse/permissions';

export default function ClientPage() {
  return (
    <AuthorizedRoute title="Initiator / Approver dashboard" description="Raise, review and verify the findings of your organization." permissions={PERMISSIONS.clientWorkspace}>
      <div className="grid gap-4 md:grid-cols-3">
        <DashboardCard title="Findings" value="Workspace" description="Review assigned findings and operational queues." />
        <DashboardCard title="Approvals" value="Queue" description="Review findings assigned to you and extension requests for findings you raised." />
        <DashboardCard title="Verification" value="Queue" description="Verify contractor responses and close findings." />
      </div>
      <div className="mt-6">
        <a href="/dashboard/findings" className="text-primary text-sm font-medium underline-offset-4 hover:underline">
          Open the Findings Register →
        </a>
        <Button className="ml-4" nativeButton={false} render={<Link href="/dashboard/findings/new" />}>
          Raise New Finding
        </Button>
      </div>
    </AuthorizedRoute>
  );
}
