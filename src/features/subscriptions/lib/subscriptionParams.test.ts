import { describe, expect, it } from 'vitest';

import type { SubscriptionListParams, SubscriptionSummary } from '@/entities/subscription/types';

import {
  hasActiveSubscriptionFilters,
  readSubscriptionParams,
  toSubscriptionSearchParams,
} from './subscriptionParams';
import {
  formatSubscriptionDate,
  subscriptionPlanLabel,
  subscriptionStatusPresentation,
  summarizeSubscriptions,
} from './subscriptionPresentation';

describe('subscription URL params', () => {
  it('reads valid search, filters, page, and page size', () => {
    expect(
      readSubscriptionParams(
        new URLSearchParams('search=lumina&status=trialing&plan=growth&page=2&pageSize=5'),
      ),
    ).toEqual({
      search: 'lumina',
      status: 'trialing',
      plan: 'growth',
      page: 2,
      pageSize: 5,
    });
  });

  it('normalizes invalid enums, non-positive pages, and page sizes to defaults', () => {
    expect(
      readSubscriptionParams(
        new URLSearchParams('status=broken&plan=basic&page=-2&pageSize=99'),
      ),
    ).toEqual({ search: '', status: undefined, plan: undefined, page: 1, pageSize: 10 });
  });

  it('accepts only positive integer pages and the allowed page sizes', () => {
    expect(readSubscriptionParams(new URLSearchParams('page=2.5&pageSize=15'))).toMatchObject({
      page: 1,
      pageSize: 10,
    });
    expect(readSubscriptionParams(new URLSearchParams('page=3&pageSize=20'))).toMatchObject({
      page: 3,
      pageSize: 20,
    });
  });

  it('omits defaults while preserving search, filters, page, and page size order', () => {
    const params: SubscriptionListParams = {
      search: 'lumina',
      status: 'paused',
      plan: 'enterprise',
      page: 3,
      pageSize: 20,
    };

    expect(toSubscriptionSearchParams(params).toString()).toBe(
      'search=lumina&status=paused&plan=enterprise&page=3&pageSize=20',
    );
    expect(toSubscriptionSearchParams({ search: '', page: 1, pageSize: 10 }).toString()).toBe('');
  });

  it('detects active search and filters without considering pagination', () => {
    expect(hasActiveSubscriptionFilters({ search: 'lumina', page: 1, pageSize: 10 })).toBe(true);
    expect(
      hasActiveSubscriptionFilters({ search: '', status: 'active', page: 1, pageSize: 10 }),
    ).toBe(true);
    expect(hasActiveSubscriptionFilters({ search: '', page: 2, pageSize: 20 })).toBe(false);
  });
});

describe('subscription presentation', () => {
  it('provides localized plan and status presentation', () => {
    expect(subscriptionPlanLabel).toEqual({
      starter: 'Starter',
      growth: 'Growth',
      enterprise: 'Enterprise',
    });
    expect(subscriptionStatusPresentation).toEqual({
      active: { label: 'Activa', tone: 'success' },
      trialing: { label: 'En prueba', tone: 'info' },
      paused: { label: 'Pausada', tone: 'neutral' },
      canceled: { label: 'Cancelada', tone: 'neutral' },
    });
  });

  it('formats subscription dates in UTC using the es-PE short date format', () => {
    expect(formatSubscriptionDate('2026-07-08T23:00:00-05:00')).toMatch(/09.*jul.*2026/i);
  });

  it('calculates counts for every subscription status', () => {
    const statuses: Array<'active' | 'trialing' | 'paused' | 'canceled'> = [
      'active',
      'active',
      'paused',
    ];

    expect(summarizeSubscriptions(statuses)).toEqual<SubscriptionSummary>({
      active: 2,
      trialing: 0,
      paused: 1,
      canceled: 0,
    });
  });
});
