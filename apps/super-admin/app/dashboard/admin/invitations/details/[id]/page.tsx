'use client';

import { useParams, useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import { AdminPageHeader } from '@workspace/ui/components/admin/admin-ui';
import { Badge } from '@workspace/ui/components/badge';
import { Button } from '@workspace/ui/components/button';
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card';
import { toast } from '@workspace/ui/components/toast';
import { PERMISSIONS } from '@workspace/hse/permissions';
import { useProjects } from '@workspace/hse/use-master-data';
import {
  useAdminOrganizations,
  useAdminInvitations,
  useResendAdminInvitation,
  useRevokeAdminInvitation,
} from '@workspace/hse/admin-service';
import { errorMessage } from '@workspace/hse/api-errors';

export default function AdminInvitationDetailsPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const organizations = useAdminOrganizations();
  const { data: projects = [] } = useProjects();
  const invitations = useAdminInvitations();
  const resend = useResendAdminInvitation();
  const revoke = useRevokeAdminInvitation();

  const invitation = invitations.data?.find((entry) => entry.id === id);
  const organization = organizations.data?.find(
    (entry) => entry.id === invitation?.organizationId,
  );

  return (
    <AuthorizedRoute
      title="Invitation"
      description="The state of an invitation and the actions available on it."
      permissions={PERMISSIONS.manageInvitations}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="Invitation"
          description="The state of an invitation and the actions available on it."
          action={
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/admin/invitations')}
            >
              Back to invitations
            </Button>
          }
        />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {invitation?.email ?? 'Invitation'}
              {invitation ? (
                <Badge variant="outline">{invitation.status}</Badge>
              ) : null}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 text-sm">
            <dl className="grid gap-3 md:grid-cols-2">
              <div className="flex flex-col gap-1">
                <dt className="text-muted-foreground">Organization</dt>
                <dd>{organization?.name ?? invitation?.organizationId ?? '—'}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-muted-foreground">Role</dt>
                <dd>{invitation?.role ?? '—'}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-muted-foreground">Expires</dt>
                <dd>
                  {invitation
                    ? new Date(invitation.expiresAt).toLocaleString()
                    : '—'}
                </dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-muted-foreground">Projects</dt>
                <dd>
                  {invitation && invitation.projectIds.length > 0
                    ? invitation.projectIds
                        .map(
                          (projectId) =>
                            projects.find((project) => project.id === projectId)
                              ?.name ?? projectId,
                        )
                        .join(', ')
                    : '—'}
                </dd>
              </div>
            </dl>

            {invitation?.status === 'pending' ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  disabled={resend.isPending}
                  onClick={() => {
                    resend.mutate(
                      { id: invitation.id },
                      {
                      onSuccess: () =>
                        toast.success(
                          'Invitation resent',
                          `A new link was sent to ${invitation.email}.`,
                        ),
                      onError: (error) =>
                        toast.error(
                          'The invitation was not resent',
                          errorMessage(error, 'The request failed.'),
                        ),
                    });
                  }}
                >
                  Resend
                </Button>
                <Button
                  variant="destructive"
                  disabled={revoke.isPending}
                  onClick={() => {
                    revoke.mutate(
                      { id: invitation.id },
                      {
                      onSuccess: () =>
                        toast.success(
                          'Invitation revoked',
                          `The invitation of ${invitation.email} is no longer valid.`,
                        ),
                      onError: (error) =>
                        toast.error(
                          'The invitation was not revoked',
                          errorMessage(error, 'The request failed.'),
                        ),
                    });
                  }}
                >
                  Revoke
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </AuthorizedRoute>
  );
}
