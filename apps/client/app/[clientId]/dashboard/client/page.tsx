'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import { DashboardCard } from '@workspace/ui/components/dashboard-card';
import { Button } from '@workspace/ui/components/button';
import { PERMISSIONS } from '@workspace/hse/permissions';
import { useAuth } from '@workspace/hse/auth-context';
import { roleHasPermission } from '@workspace/hse/auth-client';

export default function ClientDashboardPage() {
  const { clientId } = useParams<{ clientId: string }>();
  const { role } = useAuth();
  const canCreateFinding = roleHasPermission(role, PERMISSIONS.createFinding);
  const findingsPath = `/${clientId}/findings`;

  return (
    <AuthorizedRoute title="Client Dashboard" permissions={PERMISSIONS.clientWorkspace}>
      <div className="grid gap-4 md:grid-cols-3">
        <DashboardCard
          title="Findings"
          value="Register"
          description="Raise, track, and review the findings of your organization."
        />
        <DashboardCard
          title="Approvals"
          value="Queue"
          description="Approve, return, or reject a submitted finding."
        />
        <DashboardCard
          title="Verification"
          value="Queue"
          description="Accept the contractor response or return it for revision."
        />
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button nativeButton={false} render={<Link href={findingsPath} />}>
          Open the findings register
        </Button>
        {canCreateFinding ? (
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={`${findingsPath}/new`} />}
          >
            Raise New Finding
          </Button>
        ) : null}
      </div>
    </AuthorizedRoute>
  );
}
