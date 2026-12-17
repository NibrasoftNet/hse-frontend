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
import {
  useAdminOrganizations,
  useCreateAdminUser,
} from '@workspace/hse/admin-service';
import { errorMessage } from '@workspace/hse/api-errors';
import {
  clientRoleOptions,
  userCreateSchema,
  type UserCreateFormValues,
} from '@/lib/admin-schemas';

export default function NewAdminUserPage() {
  const router = useRouter();
  const organizationsQuery = useAdminOrganizations();
  const organizations = (organizationsQuery.data ?? []).filter(
    (organization) => organization.active,
  );
  const createUser = useCreateAdminUser();

  const organizationOptions = [
    ...organizations
      .filter((organization) => organization.type === 'client')
      .map((organization) => ({
        value: organization.id,
        label: organization.name,
        type: 'client' as const,
      })),
    ...organizations
      .filter((organization) => organization.type === 'contractor')
      .map((organization) => ({
      value: organization.id,
      label: organization.name,
      type: 'contractor' as const,
      })),
  ];

  return (
    <AuthorizedRoute
      title=""
      description=""
      permissions={PERMISSIONS.manageUsers}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="New user"
          description="Create an account and assign it to a client or a contractor organization."
          action={
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/admin/users')}
            >
              Back to users
            </Button>
          }
        />

        <PermissionForm<UserCreateFormValues>
          schema={userCreateSchema}
          permissions={PERMISSIONS.manageUsers}
          submitLabel="Create user"
          submitPending={createUser.isPending}
          defaultValues={{
            name: '',
            email: '',
            password: '',
            organizationId: '',
            role: 'INITIATOR',
          }}
          fields={[
            {
              name: 'name',
              label: 'Full name',
              placeholder: 'Aisha Al Nuaimi',
              required: true,
            },
            {
              name: 'email',
              label: 'Email address',
              type: 'email',
              placeholder: 'name@qafco.com',
              required: true,
            },
            {
              name: 'password',
              label: 'Temporary password',
              type: 'password',
              description: 'Use 8–128 characters, including uppercase, lowercase, and a special character. The user can change it later.',
              required: true,
            },
            {
              name: 'organizationId',
              label: 'Organization',
              type: 'select',
              placeholder: 'Select an organization',
              description:
                'The roles of the account depend on the type of the organization.',
              options: organizationOptions.map((organization) => ({
                value: organization.value,
                label: organization.label,
              })),
              required: true,
            },
          ]}
          onCancel={() => router.push('/dashboard/admin/users')}
          onSubmit={async (values) => {
            try {
              await createUser.mutateAsync({
                name: values.name,
                email: values.email,
                password: values.password,
                organizationId: values.organizationId,
                role: values.role,
              });

              toast.success('User created', `${values.name} can now sign in.`);
              router.push('/dashboard/admin/users');
            } catch (error) {
              toast.error(
                'The user was not created',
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
