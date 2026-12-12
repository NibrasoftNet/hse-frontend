'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import { DashboardCard } from '@workspace/ui/components/dashboard-card';
import { Button } from '@workspace/ui/components/button';
import { PERMISSIONS } from '@workspace/hse/permissions';

export default function ContractorDashboardPage() {
  const { contractorId } = useParams<{ contractorId: string }>();
  const queuesPath = `/${contractorId}/queues`;

  return (
    <AuthorizedRoute title="Contractor Dashboard" permissions={PERMISSIONS.contractorWorkspace}>
      <div className="grid gap-4 md:grid-cols-3">
        <DashboardCard
          title="Awaiting My Action"
          value="Queue"
          description="Findings that need a corrective and preventive response."
        />
        <DashboardCard
          title="Returned Findings"
          value="Queue"
          description="Responses the verifier returned for revision."
        />
        <DashboardCard
          title="Pending Verification"
          value="Read only"
          description="Responses already submitted; the verifier reviews them."
        />
      </div>
      <div className="mt-6">
        <Button nativeButton={false} render={<Link href={queuesPath} />}>
          Open my queues
        </Button>
      </div>
    </AuthorizedRoute>
  );
}
