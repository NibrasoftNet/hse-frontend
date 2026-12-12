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
  useAdminCategories,
  useSetAdminCategoryActive,
} from '@workspace/hse/admin-service';
import { errorMessage } from '@workspace/hse/api-errors';
import { useAdminPaginatedList } from '@workspace/hse/admin-master-data-service';
import type { FindingCategoryDto } from '@workspace/api-client';

export default function AdminCategoriesPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const categories = useAdminCategories();
  const paginatedCategories = useAdminPaginatedList<FindingCategoryDto>(
    'findingsCategoriesControllerListV1Paginated', '/api/v1/findings/categories/paginated', page,
  );
  const setActive = useSetAdminCategoryActive();

  const categoryName = (categoryId?: string | null) =>
    categories.data?.find((category) => category.id === categoryId)?.name ??
    '—';

  const columns: Array<AdminColumn<FindingCategoryDto>> = [
    {
      key: 'name',
      header: 'Name',
      render: (category) => category.name,
    },
    {
      key: 'slug',
      header: 'Slug',
      render: (category) => category.slug,
    },
    {
      key: 'type',
      header: 'Type',
      render: (category) => (
        <Badge variant="outline">{category.type}</Badge>
      ),
    },
    {
      key: 'parent',
      header: 'Parent',
      render: (category) => categoryName(category.parentId),
    },
    {
      key: 'sortOrder',
      header: 'Order',
      render: (category) => category.sortOrder,
    },
    {
      key: 'active',
      header: 'Status',
      render: (category) => (
        <Badge variant={category.active ? 'default' : 'secondary'}>
          {category.active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (category) => (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              router.push(`/dashboard/admin/categories/details/${category.id}`)
            }
          >
            Edit
          </Button>
          {category.active ? (
            <ConfirmActionButton
              size="sm"
              label="Deactivate"
              title={`Deactivate ${category.name}?`}
              description="This category will no longer be available for new findings."
              confirmLabel="Deactivate category"
              onConfirm={() => {
              setActive.mutate(
                { id: category.id, active: false },
                {
                  onSuccess: () =>
                    toast.success(
                      category.active
                        ? 'Category deactivated'
                        : 'Category activated',
                      `${category.name} was updated.`,
                    ),
                  onError: (error) =>
                    toast.error(
                      'The category was not updated',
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
                  { id: category.id, active: true },
                  {
                    onSuccess: () =>
                      toast.success('Category activated', `${category.name} was updated.`),
                    onError: (error) =>
                      toast.error('The category was not updated', errorMessage(error, 'The request failed.')),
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
      permissions={PERMISSIONS.manageCategories}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="Finding categories"
          description="Maintain the hazard and environmental categories offered by the finding form."
          action={
            <Button
              onClick={() => router.push('/dashboard/admin/categories/new')}
            >
              New category
            </Button>
          }
        />

        <AdminTable
          columns={columns}
          rows={paginatedCategories.data?.data ?? []}
          getRowId={(category) => category.id}
          loading={paginatedCategories.isLoading}
          emptyMessage="No category has been created yet."
        />
        <AdminPagination
          currentPage={paginatedCategories.data?.meta.currentPage ?? page}
          totalPages={paginatedCategories.data?.meta.totalPages ?? 1}
          onPageChange={setPage}
        />
      </div>
    </AuthorizedRoute>
  );
}
