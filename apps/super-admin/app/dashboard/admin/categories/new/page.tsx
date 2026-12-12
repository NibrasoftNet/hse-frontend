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
  useAdminCategories,
  useCreateAdminCategory,
} from '@workspace/hse/admin-service';
import { errorMessage } from '@workspace/hse/api-errors';
import {
  categorySchema,
  categoryTypeOptions,
  type CategoryFormValues,
} from '@/lib/admin-schemas';

export default function NewAdminCategoryPage() {
  const router = useRouter();
  const categories = useAdminCategories();
  const createCategory = useCreateAdminCategory();

  return (
    <AuthorizedRoute
      title=""
      description=""
      permissions={PERMISSIONS.manageCategories}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="New category"
          description="A category groups the findings of the form under a hazard or an environmental type."
          action={
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/admin/categories')}
            >
              Back to categories
            </Button>
          }
        />

        <PermissionForm<CategoryFormValues>
          schema={categorySchema}
          permissions={PERMISSIONS.manageCategories}
          submitLabel="Create category"
          submitPending={createCategory.isPending}
          defaultValues={{
            name: '',
            slug: '',
            type: 'hazard',
            parentId: '',
            sortOrder: 0,
            active: true,
          }}
          fields={[
            {
              name: 'name',
              label: 'Name',
              placeholder: 'Working at height',
              required: true,
            },
            {
              name: 'slug',
              label: 'Slug',
              placeholder: 'working-at-height',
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
              description: 'A subcategory belongs to a main category.',
              options: (categories.data ?? []).map((category) => ({
                value: category.id,
                label: category.name,
              })),
            },
            {
              name: 'sortOrder',
              label: 'Order',
              type: 'number',
              description: 'The order the categories are listed in.',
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
              await createCategory.mutateAsync({
                name: values.name,
                slug: values.slug,
                type: values.type,
                parentId: values.parentId ? values.parentId : undefined,
                sortOrder: values.sortOrder,
                active: values.active,
              });

              toast.success('Category created', `${values.name} was added.`);
              router.push('/dashboard/admin/categories');
            } catch (error) {
              toast.error(
                'The category was not created',
                errorMessage(error, 'The request failed.'),
              );
            }
          }}
        />
      </div>
    </AuthorizedRoute>
  );
}
