'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { dashboardPath, useAuth } from '@/lib/auth-context';
import { DashboardLoading } from '@workspace/ui/components/dashboard-loading';

export default function DashboardPage() {
  const router = useRouter();
  const { session, role, roleResolved } = useAuth();

  useEffect(() => {
    if (session && roleResolved) {
      router.replace(dashboardPath(role));
    } else if (session === null) {
      router.replace('/sign-in');
    }
  }, [router, role, roleResolved, session]);

  return <DashboardLoading />;
}
