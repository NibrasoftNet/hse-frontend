'use client';

import { useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  AdminPageHeader,
  PermissionForm,
} from '@workspace/ui/components/admin/admin-ui';
import { Button } from '@workspace/ui/components/button';
import { toast } from '@workspace/ui/components/toast';
import { PERMISSIONS } from '@workspace/hse/permissions';
import {
  useAdminOrganizations,
  useCreateAdminProject,
} from '@workspace/hse/admin-service';
import { errorMessage } from '@workspace/hse/api-errors';
import {
  projectSchema,
  type ProjectFormValues,
} from '@/lib/admin-schemas';

export default function NewAdminProjectPage() {
  const router = useRouter();
  const organizationsQuery = useAdminOrganizations();
  const createProject = useCreateAdminProject();
  const organizations = (organizationsQuery.data ?? []).filter(
    (organization) => organization.active,
  );

  const clientOrganizations = organizations.filter(
    (organization) => organization.type === 'client',
  );

  return (
    <AuthorizedRoute
      title=""
      description=""
      permissions={PERMISSIONS.manageProjects}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="New project"
          description="A project links one client organization to one contractor organization."
          action={
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/admin/projects')}
            >
              Back to projects
            </Button>
          }
        />

        <PermissionForm<ProjectFormValues>
          schema={projectSchema}
          permissions={PERMISSIONS.manageProjects}
          submitLabel="Create project"
          submitPending={createProject.isPending}
          defaultValues={{
            name: '',
            description: '',
            location: '',
            clientId: '',
            contractorId: '',
            active: true,
          }}
          fields={[
            {
              name: 'name',
              label: 'Project name',
              placeholder: 'Urea Plant Revamp',
              required: true,
            },
            {
              name: 'location',
              label: 'Location',
              placeholder: 'Ras Laffan',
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
              description: 'An inactive project is hidden by the workspaces.',
            },
          ]}
          onCancel={() => router.push('/dashboard/admin/projects')}
          onSubmit={async (values) => {
            try {
              await createProject.mutateAsync({
                name: values.name,
                description: values.description ? values.description : undefined,
                location: values.location ? values.location : undefined,
                clientId: values.clientId,
                contractorId: values.contractorId,
                active: values.active,
              });

              toast.success('Project created', `${values.name} was added.`);
              router.push('/dashboard/admin/projects');
            } catch (error) {
              toast.error(
                'The project was not created',
                errorMessage(error, 'The request failed.'),
              );
            }
          }}
        />
      </div>
    </AuthorizedRoute>
  );
}
