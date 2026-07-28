import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PlanDistribution } from './PlanDistribution';

describe('PlanDistribution', () => {
  it('shows a contextual empty state', () => {
    render(<PlanDistribution data={[]} />);

    expect(screen.getByText('No hay datos de planes para mostrar.')).toBeInTheDocument();
  });
});
