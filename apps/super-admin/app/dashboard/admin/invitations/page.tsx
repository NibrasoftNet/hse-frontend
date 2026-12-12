'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  AdminPageHeader,
  AdminPagination,
  AdminTable,
  type AdminColumn,
} from '@workspace/ui/components/admin/admin-ui';
import { Badge } from '@workspace/ui/components/badge';
import { Button } from '@workspace/ui/components/button';
import { toast } from '@workspace/ui/components/toast';
import { PERMISSIONS } from '@workspace/hse/permissions';
import { useProjects } from '@workspace/hse/use-master-data';
import {
  useAdminOrganizations,
  useResendAdminInvitation,
  useRevokeAdminInvitation,
} from '@workspace/hse/admin-service';
import { errorMessage } from '@workspace/hse/api-errors';
import { useAdminPaginatedList } from '@workspace/hse/admin-master-data-service';
import type { ProjectInvitationDto } from '@workspace/api-client';

const STATUS_VARIANT: Record<
  ProjectInvitationDto['status'],
  'default' | 'outline' | 'destructive' | 'secondary'
> = {
  pending: 'outline',
  accepted: 'default',
  cancelled: 'secondary',
  revoked: 'destructive',
};

export default function AdminInvitationsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const organizations = useAdminOrganizations();
  const { data: projects = [] } = useProjects();
  const invitations = useAdminPaginatedList<ProjectInvitationDto>(
    'invitationsControllerFindAllV1Paginated', '/api/v1/invitations/paginated', page,
  );
  const resend = useResendAdminInvitation();
  const revoke = useRevokeAdminInvitation();

  const organizationName = (organizationId: string) =>
    organizations.data?.find((organization) => organization.id === organizationId)?.name ??
    organizationId;

  const projectName = (projectId: string) =>
    projects.find((project) => project.id === projectId)?.name ?? projectId;

  const columns: Array<AdminColumn<ProjectInvitationDto>> = [
    {
      key: 'email',
      header: 'Email',
      render: (invitation) => invitation.email,
    },
    {
      key: 'organization',
      header: 'Organization',
      render: (invitation) => organizationName(invitation.organizationId),
    },
    {
      key: 'role',
      header: 'Role',
      render: (invitation) => invitation.role,
    },
    {
      key: 'projects',
      header: 'Projects',
      render: (invitation) =>
        invitation.projectIds.length > 0
          ? invitation.projectIds.map(projectName).join(', ')
          : '—',
    },
    {
      key: 'status',
      header: 'Status',
      render: (invitation) => (
        <Badge variant={STATUS_VARIANT[invitation.status]}>
          {invitation.status}
        </Badge>
      ),
    },
    {
      key: 'expiresAt',
      header: 'Expires',
      render: (invitation) =>
        new Date(invitation.expiresAt).toLocaleDateString(),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (invitation) => (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              router.push(`/dashboard/admin/invitations/details/${invitation.id}`)
            }
          >
            View
          </Button>
          {invitation.status === 'pending' ? (
            <>
              <Button
                variant="ghost"
                size="sm"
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
                size="sm"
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
            </>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <AuthorizedRoute
      title=""
      description=""
      permissions={PERMISSIONS.manageInvitations}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="Invitations"
          description="Invite users to an organization and follow the state of every invitation."
          action={
            <Button
              onClick={() => router.push('/dashboard/admin/invitations/new')}
            >
              New invitation
            </Button>
          }
        />

        <AdminTable
          columns={columns}
          rows={invitations.data?.data ?? []}
          getRowId={(invitation) => invitation.id}
          loading={invitations.isLoading}
          emptyMessage="No invitation has been sent yet."
        />
        <AdminPagination
          currentPage={invitations.data?.meta.currentPage ?? page}
          totalPages={invitations.data?.meta.totalPages ?? 1}
          onPageChange={setPage}
        />
      </div>
    </AuthorizedRoute>
  );
}
