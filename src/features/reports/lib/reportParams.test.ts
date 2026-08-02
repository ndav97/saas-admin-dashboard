import { describe, expect, it } from 'vitest';

import { readReportParams, toReportSearchParams } from './reportParams';

describe('report URL params', () => {
  it('uses the six-month period by default', () => {
    expect(readReportParams(new URLSearchParams())).toEqual({ period: '6m' });
  });

  it('reads valid period and plan filters', () => {
    expect(readReportParams(new URLSearchParams('period=12m&plan=growth'))).toEqual({
      period: '12m',
      plan: 'growth',
    });
  });

  it('normalizes invalid period and plan filters to defaults', () => {
    expect(readReportParams(new URLSearchParams('period=bad&plan=bad'))).toEqual({
      period: '6m',
    });
  });

  it('serializes only non-default values', () => {
    expect(toReportSearchParams({ period: '6m' }).toString()).toBe('');
    expect(toReportSearchParams({ period: '12m', plan: 'enterprise' }).toString()).toBe(
      'period=12m&plan=enterprise',
    );
  });
});
