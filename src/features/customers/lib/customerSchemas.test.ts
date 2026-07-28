import { describe, expect, it } from 'vitest';

import { createCustomerSchema, updateCustomerSchema } from './customerSchemas';

describe('customer schemas', () => {
  it('rejects invalid customer creation input with localized errors', () => {
    const result = createCustomerSchema.safeParse({
      name: 'A',
      email: 'invalid',
      company: '',
      plan: 'other',
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message)).toEqual([
        'Ingresa al menos 2 caracteres.',
        'Ingresa un email valido.',
        'Ingresa al menos 2 caracteres.',
        'Selecciona un plan.',
      ]);
    }
  });

  it('trims customer creation text values', () => {
    expect(
      createCustomerSchema.parse({
        name: '  Alex Morgan  ',
        email: 'alex@example.com',
        company: ' Acme ',
        plan: 'growth',
      }),
    ).toEqual({
      name: 'Alex Morgan',
      email: 'alex@example.com',
      company: 'Acme',
      plan: 'growth',
    });
  });

  it('requires a valid status when updating a customer', () => {
    expect(
      updateCustomerSchema.safeParse({
        name: 'Alex Morgan',
        email: 'alex@example.com',
        company: 'Acme',
        plan: 'growth',
        status: 'other',
      }).error?.issues[0]?.message,
    ).toBe('Selecciona un estado.');
  });
});
