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
  useAdminOrganizations,
  useDeleteAdminProject,
} from '@workspace/hse/admin-service';
import { errorMessage } from '@workspace/hse/api-errors';
import { useAdminPaginatedList } from '@workspace/hse/admin-master-data-service';
import type { ProjectDto } from '@workspace/api-client';

export default function AdminProjectsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const organizations = useAdminOrganizations();
  const projects = useAdminPaginatedList<ProjectDto>(
    'projectsControllerFindAllV1Paginated', '/api/v1/projects/paginated', page,
  );
  const deleteProject = useDeleteAdminProject();

  const organizationName = (organizationId: string) =>
    organizations.data?.find((organization) => organization.id === organizationId)
      ?.name ?? organizationId;

  const columns: Array<AdminColumn<ProjectDto>> = [
    {
      key: 'name',
      header: 'Name',
      render: (project) => project.name,
    },
    {
      key: 'location',
      header: 'Location',
      render: (project) => project.location ?? '—',
    },
    {
      key: 'client',
      header: 'Client',
      render: (project) => organizationName(project.clientId),
    },
    {
      key: 'contractor',
      header: 'Contractor',
      render: (project) => organizationName(project.contractorId),
    },
    {
      key: 'active',
      header: 'Status',
      render: (project) => (
        <Badge variant={project.active ? 'default' : 'secondary'}>
          {project.active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (project) => (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              router.push(`/dashboard/admin/projects/details/${project.id}`)
            }
          >
            Edit
          </Button>
          <ConfirmActionButton
            variant="destructive"
            size="sm"
            disabled={deleteProject.isPending}
            label="Delete"
            title={`Delete ${project.name}?`}
            description="This permanently deletes the project and cannot be undone."
            confirmLabel="Delete project"
            cancelLabel="Cancel"
            onConfirm={() => {
              deleteProject.mutate(
                { id: project.id },
                {
                  onSuccess: () =>
                    toast.success(
                      'Project deleted',
                      `${project.name} was removed.`,
                    ),
                  onError: (error) =>
                    toast.error(
                      'The project was not deleted',
                      errorMessage(error, 'The request failed.'),
                    ),
                },
              );
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <AuthorizedRoute
      title=""
      description=""
      permissions={PERMISSIONS.manageProjects}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="Projects"
          description="A project links one client organization to one contractor organization."
          action={
            <Button onClick={() => router.push('/dashboard/admin/projects/new')}>
              New project
            </Button>
          }
        />

        <AdminTable
          columns={columns}
          rows={projects.data?.data ?? []}
          getRowId={(project) => project.id}
          loading={projects.isLoading}
          emptyMessage="No project has been created yet."
        />
        <AdminPagination
          currentPage={projects.data?.meta.currentPage ?? page}
          totalPages={projects.data?.meta.totalPages ?? 1}
          onPageChange={setPage}
        />
      </div>
    </AuthorizedRoute>
  );
}
