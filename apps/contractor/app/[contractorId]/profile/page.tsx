'use client';

import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import { ProfilePage } from '@workspace/ui/components/profile/profile-page';
import { PERMISSIONS } from '@workspace/hse/permissions';

export default function ContractorProfilePage() {
  return (
    <AuthorizedRoute
      title="Profile"
      permissions={PERMISSIONS.contractorWorkspace}
    >
      <ProfilePage />
    </AuthorizedRoute>
  );
}
