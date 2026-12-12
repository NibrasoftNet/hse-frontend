'use client';

import { useParams, useRouter } from 'next/navigation';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  AdminPageHeader,
  PermissionForm,
} from '@workspace/ui/components/admin/admin-ui';
import { Button } from '@workspace/ui/components/button';
import { toast } from '@workspace/ui/components/toast';
import { PERMISSIONS } from '@workspace/hse/permissions';
import {
  useAdminCategories,
  useUpdateAdminCategory,
} from '@workspace/hse/admin-service';
import { errorMessage } from '@workspace/hse/api-errors';
import {
  categorySchema,
  categoryTypeOptions,
  type CategoryFormValues,
} from '@/lib/admin-schemas';

export default function AdminCategoryDetailsPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const categories = useAdminCategories();
  const updateCategory = useUpdateAdminCategory();

  const category = categories.data?.find((entry) => entry.id === id);

  return (
    <AuthorizedRoute
      title=""
      description=""
      permissions={PERMISSIONS.manageCategories}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="Edit category"
          description="Change the name, the type and the availability of a finding category."
          action={
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/admin/categories')}
            >
              Back to categories
            </Button>
          }
        />

        {category ? (
          <PermissionForm<CategoryFormValues>
            schema={categorySchema}
            permissions={PERMISSIONS.manageCategories}
            submitLabel="Save category"
            submitPending={updateCategory.isPending}
            defaultValues={{
              name: category.name,
              slug: category.slug,
              type: category.type,
              parentId: category.parentId ?? '',
              sortOrder: category.sortOrder,
              active: category.active,
            }}
            fields={[
              {
                name: 'name',
                label: 'Name',
                required: true,
              },
              {
                name: 'slug',
                label: 'Slug',
                description: 'The identifier used by the API and the exports.',
                required: true,
              },
              {
                name: 'type',
                label: 'Type',
                type: 'select',
                options: categoryTypeOptions.map((option) => ({
                  value: option.value,
                  label: option.label,
                })),
                required: true,
              },
              {
                name: 'parentId',
                label: 'Parent category',
                type: 'select',
                placeholder: 'No parent category',
                options: (categories.data ?? [])
                  .filter((entry) => entry.id !== category.id)
                  .map((entry) => ({
                    value: entry.id,
                    label: entry.name,
                  })),
              },
              {
                name: 'sortOrder',
                label: 'Order',
                type: 'number',
              },
              {
                name: 'active',
                label: 'Active',
                type: 'checkbox',
                description: 'An inactive category is hidden by the finding form.',
              },
            ]}
            onCancel={() => router.push('/dashboard/admin/categories')}
            onSubmit={async (values) => {
              try {
                await updateCategory.mutateAsync({
                  id: category.id,
                  dto: {
                    name: values.name,
                    slug: values.slug,
                    type: values.type,
                    parentId: values.parentId ? values.parentId : undefined,
                    sortOrder: values.sortOrder,
                    active: values.active,
                  },
                });

                toast.success('Category saved', `${values.name} was updated.`);
                router.push('/dashboard/admin/categories');
              } catch (error) {
                toast.error(
                  'The category was not saved',
                  errorMessage(error, 'The request failed.'),
                );
              }
            }}
          />
        ) : (
          <p className="text-muted-foreground text-sm">
            {categories.isLoading
              ? 'Loading the category…'
              : 'The category does not exist any more.'}
          </p>
        )}
      </div>
    </AuthorizedRoute>
  );
}
