import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  FindingForm,
  toCreateFindingPayload,
  toFindingFormValues,
} from '@workspace/ui/components/finding/finding-form';
import type { FindingFormOptions } from '@workspace/hse/finding-types';

const options: FindingFormOptions = {
  projects: [{ id: 'project-1', name: 'QatarEnergy Urea Project' }],
  areas: [
    { id: 'area-1', name: 'Area 1' },
    { id: 'sub-area-1', name: 'Sub-area 1', parentId: 'area-1' },
  ],
  categories: [
    { id: 'category-1', name: 'Working at Height', type: 'hazard' },
    {
      id: 'subcategory-1',
      name: 'Scaffolding',
      parentId: 'category-1',
      type: 'hazard',
    },
    { id: 'env-1', name: 'Environmental', type: 'environmental' },
    {
      id: 'env-subcategory-1',
      name: 'Air Emissions',
      parentId: 'env-1',
      type: 'environmental',
    },
  ],
  findingTypes: ['Unsafe Condition', 'Unsafe Act'],
  consequences: ['Minor', 'Moderate', 'Serious', 'N/A'],
  projectPhases: ['Construction', 'Commissioning'],
  contractors: [{ id: 'contractor-1', name: 'CCC' }],
  superApprovers: [{ id: 'approver-1', name: 'Safety Lead' }],
};

function renderForm(overrides: Partial<Parameters<typeof FindingForm>[0]> = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const onCancel = vi.fn();
  render(
    <FindingForm
      options={options}
      onSubmit={onSubmit}
      onCancel={onCancel}
      {...overrides}
    />,
  );
  return { onSubmit, onCancel };
}

describe('FindingForm', () => {
  it('offers the master-data values and never asks for a risk or map location', async () => {
    const user = userEvent.setup();
    renderForm({
      initialValues: {
        classification: 'EXTERNAL',
        projectId: 'project-1',
        findingDateTime: '2026-12-01T06:00',
        areaId: 'area-1',
        place: 'Plant 1',
        contractorId: 'contractor-1',
        supervisorAvailable: 'yes',
        safetyOfficerAvailable: 'yes',
        targetDateTime: '2026-12-15T06:00',
        superApproverId: 'approver-1',
      },
    });

    expect(screen.getByLabelText('Project')).toBeInTheDocument();
    expect(screen.getByLabelText('Area')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByLabelText('Finding type')).toBeInTheDocument();
    expect(screen.getByLabelText('Potential consequence')).toBeInTheDocument();
    expect(screen.getByLabelText('Project phase')).toBeInTheDocument();
    expect(screen.getByLabelText('Main category')).toBeInTheDocument();

    expect(screen.queryByLabelText(/risk/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/gps/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/latitude/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/longitude/i)).not.toBeInTheDocument();
  });

  it('displays selected entity names instead of their ids', async () => {
    const user = userEvent.setup();
    renderForm({
      initialValues: {
        classification: 'EXTERNAL',
        projectId: 'project-1',
        findingDateTime: '2026-12-01T06:00',
        areaId: 'sub-area-1',
        place: 'Plant 1',
        contractorId: 'contractor-1',
        supervisorAvailable: 'yes',
        safetyOfficerAvailable: 'yes',
        targetDateTime: '2026-12-15T06:00',
        superApproverId: 'approver-1',
        categoryId: 'env-1',
        subcategoryId: 'env-subcategory-1',
        environmentalCategoryId: 'env-subcategory-1',
      },
    });

    expect(screen.getByLabelText('Project')).toHaveTextContent(
      'QatarEnergy Urea Project'
    );
    expect(screen.getByLabelText('Area')).toHaveTextContent('Area 1');
    expect(screen.getByLabelText('Sub-area')).toHaveTextContent('Sub-area 1');
    expect(screen.getByLabelText('Super-Approver')).toHaveTextContent(
      'Safety Lead'
    );
    expect(screen.getByLabelText('Contractor')).toHaveTextContent('CCC');

    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByLabelText('Main category')).toHaveTextContent(
      'Environmental'
    );
    expect(screen.getByLabelText('Sub category')).toHaveTextContent(
      'Air Emissions'
    );
    expect(screen.getByLabelText('Environmental category')).toHaveTextContent(
      'Air Emissions'
    );
  });

  it('hides the contractor fields for an internal finding', () => {
    renderForm({
      initialValues: { classification: 'INTERNAL' },
    });

    expect(screen.queryByLabelText('Contractor')).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText('Supervisor available'),
    ).not.toBeInTheDocument();
  });

  it('shows the contractor fields for an external finding', () => {
    renderForm({ initialValues: { classification: 'EXTERNAL' } });

    expect(screen.getByLabelText('Contractor')).toBeInTheDocument();
    expect(screen.getByLabelText('Supervisor available')).toBeInTheDocument();
  });

  it('lists a validation summary and blocks the first step', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(onSubmit).not.toHaveBeenCalled();
    const summary = await screen.findByText(/need attention before submission/i);
    expect(summary).toBeInTheDocument();
    expect(screen.getAllByText('Select the project.').length).toBeGreaterThan(0);
  });

  it('saves a draft without the contractor fields', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm({
      initialValues: {
        classification: 'EXTERNAL',
        assignmentMode: 'DIRECT_CONTRACTOR',
        projectId: 'project-1',
        findingDateTime: '2026-12-01T06:00:00.000Z',
        areaId: 'area-1',
        place: 'Plant 1',
        targetDateTime: '2026-12-15T06:00:00.000Z',
        findingType: 'Unsafe Condition',
        categoryId: 'category-1',
        potentialConsequence: 'Serious',
        activity: 'Inspection',
        description: '<p>Missing guardrail</p>',
        projectPhase: 'Construction',
      },
    });

    await user.click(screen.getByRole('button', { name: /save draft/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]?.[2]).toBe(true);
    expect(onSubmit.mock.calls[0]?.[0].contractorId).toBe('');
  });

  it('asks for confirmation before leaving the completed last step', async () => {
    const user = userEvent.setup();
    const { onCancel } = renderForm({
      initialValues: {
        classification: 'EXTERNAL',
        assignmentMode: 'DIRECT_CONTRACTOR',
        projectId: 'project-1',
        findingDateTime: '2026-12-01T06:00',
        areaId: 'area-1',
        place: 'Plant 1',
        contractorId: 'contractor-1',
        supervisorAvailable: 'yes',
        safetyOfficerAvailable: 'yes',
        investigationRequired: false,
        targetDateTime: '2026-12-15T06:00',
        superApproverId: 'approver-1',
        findingType: 'Unsafe Condition',
        categoryId: 'category-1',
        potentialConsequence: 'Serious',
        activity: 'Inspection',
        description: '<p>Missing guardrail</p>',
        projectPhase: 'Construction',
      },
    });

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByText('Discard this finding?')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(onCancel).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Discard and leave' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe('toCreateFindingPayload', () => {
  it('drops the contractor fields of an internal finding', () => {
    const payload = toCreateFindingPayload({
      classification: 'INTERNAL',
      assignmentMode: 'INTERNAL_POOL',
      projectId: 'project-1',
      findingDateTime: '2026-12-01T06:00:00.000Z',
      areaId: 'area-1',
      place: 'Plant 1',
      contractorId: 'contractor-1',
      supervisorAvailable: 'yes',
      safetyOfficerAvailable: 'yes',
      investigationRequired: false,
      targetDateTime: '2026-12-15T06:00:00.000Z',
      findingType: 'Unsafe Condition',
      categoryId: 'category-1',
      subcategoryId: '',
      potentialConsequence: 'Serious',
      consequenceExplanation: '',
      activity: 'Inspection',
      description: '<p>Missing guardrail</p>',
      immediateRectification: '',
      projectPhase: 'Construction',
      environmentalCategoryId: '',
    });

    expect(payload.contractorId).toBeUndefined();
    expect(payload.supervisorAvailable).toBeUndefined();
    expect(payload.safetyOfficerAvailable).toBeUndefined();
  });

  it('keeps the contractor fields of an external finding', () => {
    const payload = toCreateFindingPayload({
      classification: 'EXTERNAL',
      assignmentMode: 'DIRECT_CONTRACTOR',
      projectId: 'project-1',
      findingDateTime: '2026-12-01T06:00:00.000Z',
      areaId: 'area-1',
      place: 'Plant 1',
      contractorId: 'contractor-1',
      supervisorAvailable: 'yes',
      safetyOfficerAvailable: 'no',
      investigationRequired: true,
      targetDateTime: '2026-12-15T06:00:00.000Z',
      findingType: 'Unsafe Condition',
      categoryId: 'category-1',
      subcategoryId: '',
      potentialConsequence: 'Serious',
      consequenceExplanation: '',
      activity: 'Inspection',
      description: '<p>Missing guardrail</p>',
      immediateRectification: '',
      projectPhase: 'Construction',
      environmentalCategoryId: '',
    });

    expect(payload.contractorId).toBe('contractor-1');
    expect(payload.investigationRequired).toBe(true);
  });
});

describe('toFindingFormValues', () => {
  it('maps a stored finding back into the form values', () => {
    const values = toFindingFormValues({
      classification: 'EXTERNAL',
      assignmentMode: 'DIRECT_CONTRACTOR',
      projectId: 'project-1',
      findingDateTime: '2026-12-01T06:00:00.000Z',
      areaId: 'area-1',
      place: 'Plant 1',
      contractorId: 'contractor-1',
      supervisorAvailable: true,
      safetyOfficerAvailable: false,
      investigationRequired: true,
      targetDateTime: '2026-12-15T06:00:00.000Z',
      findingType: 'Unsafe Condition',
      categoryId: 'category-1',
      subcategoryId: 'subcategory-1',
      potentialConsequence: 'Serious',
      consequenceExplanation: '<p>Fatality</p>',
      activity: 'Inspection',
      description: '<p>Missing guardrail</p>',
      immediateRectification: '<p>Barrier installed</p>',
      projectPhase: 'Construction',
      environmentalCategoryId: 'env-1',
    });

    expect(values.supervisorAvailable).toBe('yes');
    expect(values.safetyOfficerAvailable).toBe('no');
    expect(values.investigationRequired).toBe(true);
    expect(values.description).toBe('<p>Missing guardrail</p>');
    expect(values.environmentalCategoryId).toBe('env-1');
  });
});
