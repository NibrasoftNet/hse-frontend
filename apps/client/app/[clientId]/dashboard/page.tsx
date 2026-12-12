'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { DashboardLoading } from '@workspace/ui/components/dashboard-loading';
import {
  useAuth,
  dashboardPath,
  isContractorRole,
} from '@workspace/hse/auth-context';

export default function ClientDashboardIndexPage() {
  const router = useRouter();
  const { clientId } = useParams<{ clientId: string }>();
  const { session, role, roleResolved } = useAuth();

  useEffect(() => {
    if (!session || !roleResolved) return;
    router.replace(
      isContractorRole(role)
        ? dashboardPath(role)
        : `/${clientId}/dashboard/client`,
    );
  }, [clientId, router, role, roleResolved, session]);

  return <DashboardLoading />;
}
