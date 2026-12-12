'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import { DashboardLoading } from '@workspace/ui/components/dashboard-loading';
import {
  useAuth,
  dashboardPath,
  isContractorRole,
} from '@workspace/hse/auth-context';
import { PERMISSIONS } from '@workspace/hse/permissions';

export default function ContractorDashboardIndexPage() {
  const router = useRouter();
  const { contractorId } = useParams<{ contractorId: string }>();
  const { session, role, roleResolved } = useAuth();

  useEffect(() => {
    if (!session || !roleResolved) return;
    router.replace(
      isContractorRole(role)
        ? `/${contractorId}/analytics/contractor`
        : dashboardPath(role),
    );
  }, [contractorId, router, role, roleResolved, session]);

  return (
    <AuthorizedRoute title="Contractor Dashboard" permissions={PERMISSIONS.contractorWorkspace}>
      <DashboardLoading />
    </AuthorizedRoute>
  );
}
