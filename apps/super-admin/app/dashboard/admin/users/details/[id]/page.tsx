'use client';

import { useParams, useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  AdminField,
  AdminPageHeader,
  ConfirmActionButton,
  PermissionForm,
} from '@workspace/ui/components/admin/admin-ui';
import { Badge } from '@workspace/ui/components/badge';
import { Button } from '@workspace/ui/components/button';
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card';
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
  useAdminUsers,
  useSetAdminUserActive,
  useUpdateAdminUser,
} from '@workspace/hse/admin-service';
import { errorMessage } from '@workspace/hse/api-errors';
import {
  clientRoleOptions,
  userUpdateSchema,
  type UserUpdateFormValues,
} from '@/lib/admin-schemas';

export default function AdminUserDetailsPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const organizationsQuery = useAdminOrganizations();
  const organizations = (organizationsQuery.data ?? []).filter(
    (organization) => organization.active,
  );
  const users = useAdminUsers();
  const updateUser = useUpdateAdminUser();
  const setActive = useSetAdminUserActive();

  const member = users.data?.find((entry) => entry.userId === id);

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
          title="Edit user"
          description="Change the name, the organization and the role of an account."
          action={
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/admin/users')}
            >
              Back to users
            </Button>
          }
        />

        {member ? (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {member.user?.name ?? member.userId}
                  <Badge variant={member.user?.active ? 'default' : 'secondary'}>
                    {member.user?.active ? 'Active' : 'Inactive'}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3 text-sm">
                <span className="text-muted-foreground">
                  {member.user?.email ?? '—'}
                </span>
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
                    variant="outline"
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
              </CardContent>
            </Card>

            <PermissionForm<UserUpdateFormValues>
              schema={userUpdateSchema}
              permissions={PERMISSIONS.manageUsers}
              submitLabel="Save user"
              submitPending={updateUser.isPending}
              defaultValues={{
                name: member.user?.name ?? '',
                organizationId: member.organizationId,
                role: member.role as UserUpdateFormValues['role'],
              }}
              fields={[
                {
                  name: 'name',
                  label: 'Full name',
                  required: true,
                },
                {
                  name: 'organizationId',
                  label: 'Organization',
                  type: 'select',
                  placeholder: 'Select an organization',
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
                  await updateUser.mutateAsync({
                    id: member.userId,
                    dto: {
                      name: values.name,
                      organizationId: values.organizationId,
                      role: values.role,
                    },
                  });

                  toast.success('User saved', `${values.name} was updated.`);
                  router.push('/dashboard/admin/users');
                } catch (error) {
                  toast.error(
                    'The user was not saved',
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
                                      <SelectItem
                                        key={role.value}
                                        value={role.value}
                                      >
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
          </>
        ) : (
          <p className="text-muted-foreground text-sm">
            {users.isLoading
              ? 'Loading the account…'
              : 'The account does not exist any more.'}
          </p>
        )}
      </div>
    </AuthorizedRoute>
  );
}
