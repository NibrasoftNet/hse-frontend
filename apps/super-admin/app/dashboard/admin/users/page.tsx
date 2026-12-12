'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  AdminPageHeader,
  AdminPagination,
  AdminTable,
  ConfirmActionButton,
  type AdminColumn,
} from '@workspace/ui/components/admin/admin-ui';
import { Badge } from '@workspace/ui/components/badge';
import { Button } from '@workspace/ui/components/button';
import { toast } from '@workspace/ui/components/toast';
import { PERMISSIONS } from '@workspace/hse/permissions';
import {
  useSetAdminUserActive,
  type AdminMember,
} from '@workspace/hse/admin-service';
import { useAdminPaginatedList } from '@workspace/hse/admin-master-data-service';
import { errorMessage } from '@workspace/hse/api-errors';

export default function AdminUsersPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const paginatedUsers = useAdminPaginatedList<AdminMember>(
    'adminUsersControllerListV1Paginated', '/api/v1/admin/users/paginated', page,
  );
  const setActive = useSetAdminUserActive();

  const columns: Array<AdminColumn<AdminMember>> = [
    {
      key: 'name',
      header: 'Name',
      render: (member) => member.user?.name ?? member.userId,
    },
    {
      key: 'email',
      header: 'Email',
      render: (member) => member.user?.email ?? '—',
    },
    {
      key: 'organization',
      header: 'Organization',
      render: (member) => member.organization?.name ?? member.organizationId,
    },
    {
      key: 'role',
      header: 'Role',
      render: (member) => member.role,
    },
    {
      key: 'active',
      header: 'Status',
      render: (member) => (
        <Badge variant={member.user?.active ? 'default' : 'secondary'}>
          {member.user?.active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (member) => (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              router.push(`/dashboard/admin/users/details/${member.userId}`)
            }
          >
            Edit
          </Button>
          {member.user?.active ? (
            <ConfirmActionButton
              size="sm"
              label="Deactivate"
              title={`Deactivate ${member.user?.name ?? 'this user'}?`}
              description="This user will lose access to the platform."
              confirmLabel="Deactivate user"
              onConfirm={() => {
              setActive.mutate(
                { id: member.userId, active: false },
                {
                  onSuccess: () =>
                    toast.success(
                      member.user?.active
                        ? 'Access deactivated'
                        : 'Access activated',
                      `${member.user?.name ?? member.userId} was updated.`,
                    ),
                  onError: (error) =>
                    toast.error(
                      'The account was not updated',
                      errorMessage(error, 'The request failed.'),
                    ),
                },
              );
              }}
            />
          ) : (
            <Button
              variant="ghost"
              size="sm"
              disabled={setActive.isPending}
              onClick={() => {
                setActive.mutate(
                  { id: member.userId, active: true },
                  {
                    onSuccess: () =>
                      toast.success('Access activated', `${member.user?.name ?? member.userId} was updated.`),
                    onError: (error) =>
                      toast.error('The account was not updated', errorMessage(error, 'The request failed.')),
                  },
                );
              }}
            >
              Activate
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AuthorizedRoute
      title=""
      description=""
      permissions={PERMISSIONS.manageUsers}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="Users"
          description="Create the accounts of the client and the contractor organizations and assign their role."
          action={
            <Button onClick={() => router.push('/dashboard/admin/users/new')}>
              New user
            </Button>
          }
        />

        <AdminTable
          columns={columns}
          rows={paginatedUsers.data?.data ?? []}
          getRowId={(member) => member.id}
          loading={paginatedUsers.isLoading}
          emptyMessage="No account has been created yet."
        />
        <AdminPagination
          currentPage={paginatedUsers.data?.meta.currentPage ?? page}
          totalPages={paginatedUsers.data?.meta.totalPages ?? 1}
          onPageChange={setPage}
        />
      </div>
    </AuthorizedRoute>
  );
}
