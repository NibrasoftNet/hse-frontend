'use client';

import { useParams } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import { NotificationCenter } from '@workspace/ui/components/notification-center';
import { PERMISSIONS } from '@workspace/hse/permissions';

export default function ClientNotificationsPage() {
  const { clientId } = useParams<{ clientId: string }>();

  return (
    <AuthorizedRoute
      title="Notifications"
      permissions={PERMISSIONS.clientWorkspace}
    >
      <NotificationCenter basePath={`/${clientId}`} />
    </AuthorizedRoute>
  );
}
