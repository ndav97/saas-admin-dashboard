import { describe, expect, it } from 'vitest';

import type { CustomerListParams } from '@/entities/customer/types';

import {
  hasActiveCustomerFilters,
  readCustomerParams,
  toCustomerSearchParams,
} from './customerParams';
import { customerPlanLabel, customerStatusPresentation, formatCustomerDate } from './customerPresentation';

describe('customer URL params', () => {
  it('reads valid search, filters, page, and page size', () => {
    expect(
      readCustomerParams(
        new URLSearchParams('search=lumina&status=active&plan=growth&page=2&pageSize=5'),
      ),
    ).toEqual({
      search: 'lumina',
      status: 'active',
      plan: 'growth',
      page: 2,
      pageSize: 5,
    });
  });

  it('normalizes invalid values to defaults', () => {
    expect(readCustomerParams(new URLSearchParams('status=x&page=-2&pageSize=99'))).toEqual({
      search: '',
      status: undefined,
      plan: undefined,
      page: 1,
      pageSize: 10,
    });
  });

  it('omits defaults while preserving the required serialization order', () => {
    const params: CustomerListParams = {
      search: 'lumina',
      status: 'trial',
      plan: 'enterprise',
      page: 3,
      pageSize: 20,
    };

    expect(toCustomerSearchParams(params).toString()).toBe(
      'search=lumina&status=trial&plan=enterprise&page=3&pageSize=20',
    );
    expect(toCustomerSearchParams({ search: '', page: 1, pageSize: 10 }).toString()).toBe('');
  });

  it('detects only active search, status, and plan filters', () => {
    expect(hasActiveCustomerFilters({ search: 'lumina', page: 1, pageSize: 10 })).toBe(true);
    expect(hasActiveCustomerFilters({ search: '', status: 'active', page: 1, pageSize: 10 })).toBe(
      true,
    );
    expect(hasActiveCustomerFilters({ search: '', page: 2, pageSize: 20 })).toBe(false);
  });
});

describe('customer presentation', () => {
  it('provides localized plan and status presentation', () => {
    expect(customerPlanLabel).toEqual({
      starter: 'Starter',
      growth: 'Growth',
      enterprise: 'Enterprise',
    });
    expect(customerStatusPresentation).toEqual({
      active: { label: 'Activo', tone: 'success' },
      trial: { label: 'Prueba', tone: 'info' },
      canceled: { label: 'Cancelado', tone: 'neutral' },
    });
  });

  it('formats dates with the es-PE short date format', () => {
    expect(formatCustomerDate('2026-07-08T12:00:00Z')).toMatch(/08.*jul.*2026/i);
    expect(formatCustomerDate('2026-07-01T00:00:00Z')).toMatch(/01.*jul.*2026/i);
  });
});
