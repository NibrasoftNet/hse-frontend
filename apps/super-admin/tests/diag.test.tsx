import { render, screen } from '@testing-library/react';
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

function dumpButtons(label: string) {
  const buttons = Array.from(document.querySelectorAll('button'));
  console.log(
    label,
    buttons.map((b) => `${b.textContent?.trim().slice(0, 24)}=${b.getAttribute('type')}`),
  );
}

describe('diagnostic', () => {
  it('lists the button types on every step', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <FindingForm
        options={options}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    dumpButtons('step0');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    dumpButtons('step1');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    dumpButtons('step2');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    dumpButtons('step3');
    console.log('onSubmit calls', onSubmit.mock.calls.length);
  });
});
