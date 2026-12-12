'use client';

import { useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  AdminField,
  AdminPageHeader,
  PermissionForm,
} from '@workspace/ui/components/admin/admin-ui';
import { Button } from '@workspace/ui/components/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select';
import { toast } from '@workspace/ui/components/toast';
import { PERMISSIONS } from '@workspace/hse/permissions';
import { useProjects } from '@workspace/hse/use-master-data';
import {
  useAdminOrganizations,
  useCreateAdminInvitation,
} from '@workspace/hse/admin-service';
import { errorMessage } from '@workspace/hse/api-errors';
import {
  clientRoleOptions,
  invitationSchema,
  type InvitationFormValues,
} from '@/lib/admin-schemas';

export default function NewAdminInvitationPage() {
  const router = useRouter();
  const organizationsQuery = useAdminOrganizations();
  const organizations = (organizationsQuery.data ?? []).filter(
    (organization) => organization.active,
  );
  const { data: projects = [] } = useProjects();
  const createInvitation = useCreateAdminInvitation();

  const clientOrganizations = organizations.filter(
    (organization) => organization.type === 'client',
  );
  const contractorOrganizations = organizations.filter(
    (organization) => organization.type === 'contractor',
  );

  const organizationOptions = [
    ...clientOrganizations.map((organization) => ({
      value: organization.id,
      label: organization.name,
      type: 'client' as const,
    })),
    ...contractorOrganizations.map((organization) => ({
      value: organization.id,
      label: organization.name,
      type: 'contractor' as const,
    })),
  ];

  return (
    <AuthorizedRoute
      title=""
      description=""
      permissions={PERMISSIONS.manageInvitations}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="New invitation"
          description="Invite a user to a client or contractor organization and assign the projects of the invitation."
          action={
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/admin/invitations')}
            >
              Back to invitations
            </Button>
          }
        />

        <PermissionForm<InvitationFormValues>
          schema={invitationSchema}
          permissions={PERMISSIONS.manageInvitations}
          submitLabel="Send invitation"
          submitPending={createInvitation.isPending}
          defaultValues={{
            email: '',
            organizationId: '',
            role: 'INITIATOR',
            projectIds: [],
          }}
          fields={[
            {
              name: 'email',
              label: 'Email address',
              type: 'email',
              placeholder: 'name@qafco.com',
              required: true,
            },
            {
              name: 'organizationId',
              label: 'Organization',
              type: 'select',
              placeholder: 'Select an organization',
              description:
                'The roles of the invitation depend on the type of the organization.',
              options: organizationOptions.map((organization) => ({
                value: organization.value,
                label: organization.label,
              })),
              required: true,
            },
            {
              name: 'projectIds',
              label: 'Projects',
              type: 'checkbox-group',
              description: 'The invitee is assigned to the selected projects.',
              options: projects.map((project) => ({
                value: project.id,
                label: project.name,
              })),
              required: true,
              className: 'md:col-span-2',
            },
          ]}
          onCancel={() => router.push('/dashboard/admin/invitations')}
          onSubmit={async (values) => {
            try {
              await createInvitation.mutateAsync({
                email: values.email,
                organizationId: values.organizationId,
                role: values.role,
                projectIds: values.projectIds,
              });

              toast.success(
                'Invitation sent',
                `${values.email} was invited to the organization.`,
              );
              router.push('/dashboard/admin/invitations');
            } catch (error) {
              toast.error(
                'The invitation was not sent',
                errorMessage(error, 'The request failed.'),
              );
            }
          }}
        >
          {(form) => (
            <form.Subscribe
              selector={(state: { values: Record<string, unknown> }) =>
                state.values.organizationId as string
              }
            >
              {(organizationId: string) => {
                const organization = organizationOptions.find(
                  (entry) => entry.value === organizationId,
                );
                const roleOptions =
                  organization?.type === 'contractor'
                    ? [{ value: 'CONTRACTOR', label: 'Contractor' }]
                    : clientRoleOptions;

                return (
                  <form.Field name="role">
                    {(field: any) => {
                      const errors = (field.state.meta.errors ??
                        []) as Array<{ message?: string } | undefined>

                      return (
                        <AdminField
                          label="Role"
                          htmlFor="role"
                          error={errors[0]?.message}
                          required
                        >
                          <Select
                            value={field.state.value as string}
                            onValueChange={(value) =>
                              field.handleChange(String(value) as never)
                            }
                          >
                            <SelectTrigger id="role" className="w-full">
                              <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectGroup>
                                {roleOptions.map((role) => (
                                  <SelectItem key={role.value} value={role.value}>
                                    {role.label}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        </AdminField>
                      )
                    }}
                  </form.Field>
                )
              }}
            </form.Subscribe>
          )}
        </PermissionForm>
      </div>
    </AuthorizedRoute>
  );
}
