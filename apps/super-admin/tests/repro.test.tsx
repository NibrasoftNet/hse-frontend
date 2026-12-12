import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FindingForm } from '@workspace/ui/components/finding/finding-form';
import type { FindingFormOptions } from '@workspace/hse/finding-types';

const options: FindingFormOptions = {
  projects: [{ id: 'project-1', name: 'QatarEnergy Urea Project' }],
  areas: [{ id: 'area-1', name: 'Area 1' }],
  categories: [
    { id: 'category-1', name: 'Working at Height', type: 'hazard' },
    { id: 'env-1', name: 'Emissions', type: 'environmental' },
  ],
  findingTypes: ['Unsafe Condition', 'Unsafe Act'],
  consequences: ['Minor', 'Moderate', 'Serious', 'N/A'],
  projectPhases: ['Construction', 'Commissioning'],
  contractors: [{ id: 'contractor-1', name: 'CCC' }],
};

const complete = {
  classification: 'EXTERNAL' as const,
  assignmentMode: 'DIRECT_CONTRACTOR' as const,
  projectId: 'project-1',
  findingDateTime: '2026-12-01T06:00',
  areaId: 'area-1',
  place: 'Plant 1',
  contractorId: 'contractor-1',
  supervisorAvailable: 'yes',
  safetyOfficerAvailable: 'yes',
  investigationRequired: false,
  targetDateTime: '2026-12-15T06:00',
  findingType: 'Unsafe Condition',
  categoryId: 'category-1',
  potentialConsequence: 'Serious',
  activity: 'Inspection',
  description: '<p>Missing guardrail</p>',
  projectPhase: 'Construction',
} as const;

describe('repro', () => {
  it('does not call the API before the submit button is clicked', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <FindingForm
        options={options}
        initialValues={complete}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(
      screen.getByRole('heading', { name: 'Review and submit' }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  it('reports the button types on the last step', async () => {
    const user = userEvent.setup();
    render(
      <FindingForm
        options={options}
        initialValues={complete}
        onSubmit={vi.fn().mockResolvedValue(undefined)}
        onCancel={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));

    const submit = screen.getByRole('button', { name: 'Submit for approval' });
    const draft = screen.getByRole('button', { name: 'Save draft' });
    const cancel = screen.getByRole('button', { name: 'Cancel' });

    console.log('submit type', submit.getAttribute('type'));
    console.log('draft type', draft.getAttribute('type'));
    console.log('cancel type', cancel.getAttribute('type'));
  });

  it('calls the API once when the submit button is clicked', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <FindingForm
        options={options}
        initialValues={complete}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(
      screen.getByRole('button', { name: 'Submit for approval' }),
    );

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    console.log('asDraft flag', onSubmit.mock.calls[0]?.[2]);
  });
});
