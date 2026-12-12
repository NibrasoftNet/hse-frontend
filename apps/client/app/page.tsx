'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLoading } from '@workspace/ui/components/dashboard-loading';
import { useAuth } from '@workspace/hse/auth-context';

export default function ClientIndexPage() {
  const router = useRouter();
  const { session, organizations, roleResolved } = useAuth();

  useEffect(() => {
    if (!session || !roleResolved) return;
    const organizationId =
      session.session.activeOrganizationId ?? organizations[0]?.id;
    if (organizationId) {
      router.replace(`/${organizationId}/dashboard/client`);
    }
  }, [organizations, router, roleResolved, session]);

  return <DashboardLoading />;
}
