'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@workspace/ui/components/button';
import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import {
  FindingsRegister,
  REGISTER_COLUMN_OPTIONS,
  type RegisterColumnKey,
  type RegisterFilters,
  type RegisterGrouping,
  type RegisterSort,
} from '@workspace/ui/components/finding/findings-register';
import { useFindingFormOptions, useFindingsList } from '@workspace/hse';
import { errorMessage } from '@workspace/hse/api-errors';
import type { FindingsListParams } from '@workspace/hse/findings-service';
import type { FindingRecord } from '@workspace/hse/finding-types';
import { PERMISSIONS } from '@workspace/hse/permissions';

const DEFAULT_COLUMNS: RegisterColumnKey[] = [
  'recordNumber',
  'findingDateTime',
  'findingType',
  'category',
  'place',
  'contractor',
  'targetDateTime',
  'status',
  'daysOpen',
  'observer',
  'approver',
];

const EMPTY_FILTERS: RegisterFilters = {
  search: '',
  status: [],
  classification: [],
  areaId: [],
  categoryId: [],
  contractorId: [],
  projectId: [],
};

export default function FindingsRegisterPage() {
  const router = useRouter();
  const { options } = useFindingFormOptions();

  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<RegisterFilters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<RegisterSort>({
    column: 'findingDateTime',
    direction: 'DESC',
  });
  const [grouping, setGrouping] = useState<RegisterGrouping>('none');
  const [columns, setColumns] = useState<RegisterColumnKey[]>(DEFAULT_COLUMNS);

  const params = useMemo(
    () => ({
      page,
      limit: 20,
      search: filters.search || undefined,
      status: filters.status.length > 0 ? filters.status : undefined,
      classification:
        filters.classification.length > 0 ? filters.classification : undefined,
      areaId: filters.areaId.length > 0 ? filters.areaId : undefined,
      categoryId:
        filters.categoryId.length > 0 ? filters.categoryId : undefined,
      contractorId:
        filters.contractorId.length > 0 ? filters.contractorId : undefined,
      projectId: filters.projectId.length > 0 ? filters.projectId : undefined,
      sortBy: [`${sort.column}:${sort.direction}`] as FindingsListParams['sortBy'],
    }),
    [page, filters, sort],
  );

  const { data, isLoading, error } = useFindingsList(params);

  const rows = (data?.data ?? []) as unknown as FindingRecord[];

  const handleFiltersChange = (next: RegisterFilters) => {
    setPage(1);
    setFilters(next);
  };

  return (
    <AuthorizedRoute title="Findings Register" permissions={PERMISSIONS.clientWorkspace}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-muted-foreground text-sm">
            Scoped to the records your role and organization can see.
          </p>
          <Button
            nativeButton={false}
            render={<Link href="/dashboard/findings/new" />}
          >
            Raise New Finding
          </Button>
        </div>

        <FindingsRegister
          findings={rows}
          totalItems={data?.meta?.totalItems ?? 0}
          currentPage={data?.meta?.currentPage ?? page}
          totalPages={data?.meta?.totalPages ?? 1}
          filters={filters}
          onFiltersChange={handleFiltersChange}
          sort={sort}
          onSortChange={(next) => {
            setPage(1);
            setSort(next);
          }}
          grouping={grouping}
          onGroupingChange={setGrouping}
          columns={columns}
          onColumnsChange={setColumns}
          onPageChange={setPage}
          onOpenFinding={(finding) => router.push(`/dashboard/findings/${finding.id}`)}
          filterOptions={{
            areas: options.areas,
            categories: options.categories,
            contractors: options.contractors,
            projects: options.projects,
          }}
          loading={isLoading}
          error={error ? errorMessage(error, 'Unable to load findings.') : null}
        />

        <p className="text-muted-foreground text-xs">
          {REGISTER_COLUMN_OPTIONS.length} columns are available. The export
          writes the rows that match the current filters.
        </p>
      </div>
    </AuthorizedRoute>
  );
}
