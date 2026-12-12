'use client';

import { useParams, useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  AdminPageHeader,
  ConfirmActionButton,
  PermissionForm,
} from '@workspace/ui/components/admin/admin-ui';
import { Badge } from '@workspace/ui/components/badge';
import { Button } from '@workspace/ui/components/button';
import { toast } from '@workspace/ui/components/toast';
import { PERMISSIONS } from '@workspace/hse/permissions';
import {
  useAdminOrganizations,
  useAdminProjects,
  useDeleteAdminProject,
  useUpdateAdminProject,
} from '@workspace/hse/admin-service';
import { errorMessage } from '@workspace/hse/api-errors';
import {
  projectSchema,
  type ProjectFormValues,
} from '@/lib/admin-schemas';

export default function AdminProjectDetailsPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const organizationsQuery = useAdminOrganizations();
  const organizations = (organizationsQuery.data ?? []).filter(
    (organization) => organization.active,
  );
  const projects = useAdminProjects();
  const updateProject = useUpdateAdminProject();
  const deleteProject = useDeleteAdminProject();

  const project = projects.data?.find((entry) => entry.id === id);
  const clientOrganizations = organizations.filter(
    (organization) => organization.type === 'client',
  );

  return (
    <AuthorizedRoute
      title="Edit project"
      description="Change the organizations, the location and the availability of a project."
      permissions={PERMISSIONS.manageProjects}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="Edit project"
          description="Change the organizations, the location and the availability of a project."
          action={
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/admin/projects')}
            >
              Back to projects
            </Button>
          }
        />

        {project ? (
          <>
            <div className="flex items-center gap-2">
              <Badge variant={project.active ? 'default' : 'secondary'}>
                {project.active ? 'Active' : 'Inactive'}
              </Badge>
              <ConfirmActionButton
                variant="destructive"
                size="sm"
                disabled={deleteProject.isPending}
                label="Delete project"
                title={`Delete ${project.name}?`}
                description="This permanently deletes the project and cannot be undone."
                confirmLabel="Delete project"
                cancelLabel="Cancel"
                onConfirm={() => {
                  deleteProject.mutate(
                    { id: project.id },
                    {
                      onSuccess: () => {
                        toast.success(
                          'Project deleted',
                          `${project.name} was removed.`,
                        );
                        router.push('/dashboard/admin/projects');
                      },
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

            <PermissionForm<ProjectFormValues>
              schema={projectSchema}
              permissions={PERMISSIONS.manageProjects}
              submitLabel="Save project"
              submitPending={updateProject.isPending}
              defaultValues={{
                name: project.name,
                description: project.description ?? '',
                location: project.location ?? '',
                clientId: project.clientId,
                contractorId: project.contractorId,
                active: project.active,
              }}
              fields={[
                {
                  name: 'name',
                  label: 'Project name',
                  required: true,
                },
                {
                  name: 'location',
                  label: 'Location',
                },
                {
                  name: 'clientId',
                  label: 'Client organization',
                  type: 'select',
                  placeholder: 'Select a client organization',
                  options: clientOrganizations.map((organization) => ({
                    value: organization.id,
                    label: organization.name,
                  })),
                  required: true,
                },
                {
                  name: 'contractorId',
                  label: 'Contractor organization',
                  type: 'select',
                  placeholder: 'Select a contractor organization',
                  options: organizations
                    .filter((organization) => organization.type === 'contractor')
                    .map((organization) => ({
                    value: organization.id,
                    label: organization.name,
                    })),
                  required: true,
                },
                {
                  name: 'description',
                  label: 'Description',
                  type: 'textarea',
                  className: 'md:col-span-2',
                },
                {
                  name: 'active',
                  label: 'Active',
                  type: 'checkbox',
                },
              ]}
              onCancel={() => router.push('/dashboard/admin/projects')}
              onSubmit={async (values) => {
                try {
                  await updateProject.mutateAsync({
                    id: project.id,
                    dto: {
                      name: values.name,
                      description: values.description ? values.description : undefined,
                      location: values.location ? values.location : undefined,
                      clientId: values.clientId,
                      contractorId: values.contractorId,
                      active: values.active,
                    },
                  });

                  toast.success('Project saved', `${values.name} was updated.`);
                  router.push('/dashboard/admin/projects');
                } catch (error) {
                  toast.error(
                    'The project was not saved',
                    errorMessage(error, 'The request failed.'),
                  );
                }
              }}
            />
          </>
        ) : (
          <p className="text-muted-foreground text-sm">
            {projects.isLoading
              ? 'Loading the project…'
              : 'The project does not exist any more.'}
          </p>
        )}
      </div>
    </AuthorizedRoute>
  );
}
