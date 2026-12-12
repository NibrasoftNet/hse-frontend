'use client';

import { useParams } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import { NotificationCenter } from '@workspace/ui/components/notification-center';
import { PERMISSIONS } from '@workspace/hse/permissions';

export default function ContractorNotificationsPage() {
  const { contractorId } = useParams<{ contractorId: string }>();

  return (
    <AuthorizedRoute
      title="Notifications"
      permissions={PERMISSIONS.contractorWorkspace}
    >
      <NotificationCenter basePath={`/${contractorId}`} />
    </AuthorizedRoute>
  );
}
