import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FindingsRegister,
  REGISTER_COLUMN_OPTIONS,
  type RegisterColumnKey,
  type RegisterFilters,
} from '@workspace/ui/components/finding/findings-register';
import { buildFinding } from './fixtures';

type RegisterProps = Parameters<typeof FindingsRegister>[0];

const EMPTY_FILTERS: RegisterFilters = {
  search: '',
  status: [],
  classification: [],
  areaId: [],
  categoryId: [],
  contractorId: [],
  projectId: [],
};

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
];

function renderRegister(overrides: Partial<RegisterProps> = {}) {
  const onFiltersChange = vi.fn<(filters: RegisterFilters) => void>();
  const onSortChange = vi.fn<NonNullable<RegisterProps['onSortChange']>>();
  const onGroupingChange =
    vi.fn<NonNullable<RegisterProps['onGroupingChange']>>();
  const onColumnsChange =
    vi.fn<NonNullable<RegisterProps['onColumnsChange']>>();
  const onPageChange = vi.fn<NonNullable<RegisterProps['onPageChange']>>();
  const onOpenFinding = vi.fn<NonNullable<RegisterProps['onOpenFinding']>>();

  const props: RegisterProps = {
    findings: [buildFinding()],
    totalItems: 1,
    currentPage: 1,
    totalPages: 1,
    filters: EMPTY_FILTERS,
    sort: { column: 'createdAt', direction: 'DESC' },
    grouping: 'none',
    columns: DEFAULT_COLUMNS,
    filterOptions: {
      areas: [{ id: 'area-1', name: 'Area 1' }],
      categories: [{ id: 'category-1', name: 'Working at Height' }],
      contractors: [{ id: 'contractor-1', name: 'CCC' }],
      projects: [{ id: 'project-1', name: 'Urea Project' }],
    },
    onFiltersChange,
    onSortChange,
    onGroupingChange,
    onColumnsChange,
    onPageChange,
    onOpenFinding,
    ...overrides,
  };

  render(<FindingsRegister {...props} />);

  return {
    props,
    onFiltersChange,
    onSortChange,
    onGroupingChange,
    onColumnsChange,
    onPageChange,
    onOpenFinding,
  };
}

describe('FindingsRegister', () => {
  beforeEach(() => {
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:register'),
      revokeObjectURL: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the scoped rows with the days open and the status label', () => {
    renderRegister();

    const table = screen.getByRole('table');
    expect(within(table).getByText('HSE-FR-00001')).toBeInTheDocument();
    expect(within(table).getByText('Pending Approval')).toBeInTheDocument();
    expect(within(table).getByText('6')).toBeInTheDocument();
    expect(within(table).getByText('CCC')).toBeInTheDocument();
  });

  it('uses the admin table appearance when requested', () => {
    renderRegister({ tableVariant: 'admin' });

    const table = screen.getByRole('table');
    expect(table).toHaveClass('min-w-[720px]');
    expect(table).not.toHaveClass('text-sm');
    expect(
      table.closest('[data-slot="table-container"]')?.parentElement
    ).not.toHaveClass('border');
  });

  it('keeps the search term in the filter state', async () => {
    const user = userEvent.setup();
    const { onFiltersChange } = renderRegister();

    await user.type(screen.getByLabelText('Search findings'), 'HSE');

    expect(onFiltersChange).toHaveBeenCalled();
    const searches = onFiltersChange.mock.calls.map((call) => call[0].search);
    expect(searches).toContain('H');
  });

  it('asks for a new sort when a sortable heading is used', async () => {
    const user = userEvent.setup();
    const { onSortChange } = renderRegister();

    await user.click(screen.getByRole('button', { name: /Finding Number/ }));

    expect(onSortChange).toHaveBeenCalledWith({
      column: 'recordNumber',
      direction: 'ASC',
    });
  });

  it('shows only the selected columns', () => {
    renderRegister({ columns: ['recordNumber', 'status'] });

    const table = screen.getByRole('table');
    expect(within(table).getByText('Finding Number')).toBeInTheDocument();
    expect(within(table).getByText('Status')).toBeInTheDocument();
    expect(within(table).queryByText('Place')).not.toBeInTheDocument();
    expect(within(table).queryByText('Days Open')).not.toBeInTheDocument();
  });

  it('offers every register column in the column menu', async () => {
    const user = userEvent.setup();
    const { onColumnsChange } = renderRegister();

    await user.click(screen.getByRole('button', { name: 'Columns' }));

    const items = await screen.findAllByRole('menuitemcheckbox');
    expect(items).toHaveLength(REGISTER_COLUMN_OPTIONS.length);

    await user.click(
      screen.getByRole('menuitemcheckbox', { name: 'Days Open' })
    );
    expect(onColumnsChange).toHaveBeenCalledWith(
      DEFAULT_COLUMNS.filter((column) => column !== 'daysOpen')
    );
  });

  it('exports the visible rows with the selected columns', async () => {
    const user = userEvent.setup();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    renderRegister({ columns: ['recordNumber', 'status'] });

    await user.click(screen.getByRole('button', { name: 'Export' }));

    expect(click).toHaveBeenCalledTimes(1);
  });

  it('shows the approver of the record in its own column', () => {
    renderRegister({
      columns: [...DEFAULT_COLUMNS, 'approver'],
      findings: [
        buildFinding({ approver: { id: 'user-2', name: 'A. Approver' } }),
      ],
    });

    const table = screen.getByRole('table');
    expect(within(table).getByText('Approver')).toBeInTheDocument();
    expect(within(table).getByText('A. Approver')).toBeInTheDocument();
  });

  it('exports the approver column with the selected rows', async () => {
    const user = userEvent.setup();
    const blobs: Blob[] = [];

    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn((blob: Blob) => {
        blobs.push(blob);
        return 'blob:register';
      }),
      revokeObjectURL: vi.fn(),
    });

    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
      () => undefined
    );

    renderRegister({
      columns: ['recordNumber', 'approver'],
      findings: [
        buildFinding({ approver: { id: 'user-2', name: 'A. Approver' } }),
      ],
    });

    await user.click(screen.getByRole('button', { name: 'Export' }));

    expect(blobs).toHaveLength(1);
    const csv = await blobs[0]!.text();
    expect(csv).toContain('"Finding Number","Approver"');
    expect(csv).toContain('"HSE-FR-00001","A. Approver"');
  });

  it('shows the empty state when nothing matches the filters', () => {
    renderRegister({ findings: [], totalItems: 0 });

    expect(
      screen.getByText('No findings match the current filters.')
    ).toBeInTheDocument();
  });

  it('groups the rows and keeps every row of a group', () => {
    renderRegister({
      grouping: 'status',
      findings: [
        buildFinding({
          id: 'finding-1',
          recordNumber: 'HSE-FR-00001',
          status: 'SUBMITTED',
        }),
        buildFinding({
          id: 'finding-2',
          recordNumber: 'HSE-FR-00002',
          status: 'SUBMITTED',
        }),
        buildFinding({
          id: 'finding-3',
          recordNumber: 'HSE-FR-00003',
          status: 'DRAFT',
        }),
      ],
    });

    expect(screen.getByText('Pending Approval (2)')).toBeInTheDocument();
    expect(screen.getByText('Draft (1)')).toBeInTheDocument();
    expect(screen.getByText('HSE-FR-00001')).toBeInTheDocument();
    expect(screen.getByText('HSE-FR-00002')).toBeInTheDocument();
    expect(screen.getByText('HSE-FR-00003')).toBeInTheDocument();
  });

  it('asks for the next page and never before the first one', async () => {
    const user = userEvent.setup();
    const { onPageChange } = renderRegister({
      currentPage: 2,
      totalPages: 3,
      totalItems: 42,
    });

    const previous = screen.getByRole('button', { name: /previous/i });
    const next = screen.getByRole('button', { name: /next/i });

    expect(previous).toBeEnabled();
    expect(next).toBeEnabled();

    await user.click(next);
    expect(onPageChange).toHaveBeenCalledWith(3);

    await user.click(previous);
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it('disables the page navigation on the first and the last page', () => {
    const { rerender } = render(
      <FindingsRegister
        findings={[buildFinding()]}
        totalItems={1}
        currentPage={1}
        totalPages={1}
        filters={EMPTY_FILTERS}
        onFiltersChange={vi.fn()}
        sort={{ column: 'createdAt', direction: 'DESC' }}
        onSortChange={vi.fn()}
        grouping="none"
        onGroupingChange={vi.fn()}
        columns={DEFAULT_COLUMNS}
        onColumnsChange={vi.fn()}
        onPageChange={vi.fn()}
        onOpenFinding={vi.fn()}
        filterOptions={{
          areas: [],
          categories: [],
          contractors: [],
          projects: [],
        }}
      />
    );

    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();

    rerender(
      <FindingsRegister
        findings={[buildFinding()]}
        totalItems={42}
        currentPage={3}
        totalPages={3}
        filters={EMPTY_FILTERS}
        onFiltersChange={vi.fn()}
        sort={{ column: 'createdAt', direction: 'DESC' }}
        onSortChange={vi.fn()}
        grouping="none"
        onGroupingChange={vi.fn()}
        columns={DEFAULT_COLUMNS}
        onColumnsChange={vi.fn()}
        onPageChange={vi.fn()}
        onOpenFinding={vi.fn()}
        filterOptions={{
          areas: [],
          categories: [],
          contractors: [],
          projects: [],
        }}
      />
    );

    expect(screen.getByRole('button', { name: /previous/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
  });

  it('shows the loading and the error states', () => {
    const { rerender } = render(
      <FindingsRegister
        findings={[]}
        totalItems={0}
        currentPage={1}
        totalPages={1}
        filters={EMPTY_FILTERS}
        onFiltersChange={vi.fn()}
        sort={{ column: 'createdAt', direction: 'DESC' }}
        onSortChange={vi.fn()}
        grouping="none"
        onGroupingChange={vi.fn()}
        columns={DEFAULT_COLUMNS}
        onColumnsChange={vi.fn()}
        onPageChange={vi.fn()}
        onOpenFinding={vi.fn()}
        filterOptions={{
          areas: [],
          categories: [],
          contractors: [],
          projects: [],
        }}
        loading
      />
    );

    expect(screen.getByText('Loading findings…')).toBeInTheDocument();

    rerender(
      <FindingsRegister
        findings={[]}
        totalItems={0}
        currentPage={1}
        totalPages={1}
        filters={EMPTY_FILTERS}
        onFiltersChange={vi.fn()}
        sort={{ column: 'createdAt', direction: 'DESC' }}
        onSortChange={vi.fn()}
        grouping="none"
        onGroupingChange={vi.fn()}
        columns={DEFAULT_COLUMNS}
        onColumnsChange={vi.fn()}
        onPageChange={vi.fn()}
        onOpenFinding={vi.fn()}
        filterOptions={{
          areas: [],
          categories: [],
          contractors: [],
          projects: [],
        }}
        error="The register could not be loaded."
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'The register could not be loaded.'
    );
  });
});
