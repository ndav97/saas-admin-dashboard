import { describe, expect, it } from 'vitest';

import { cn } from '@/shared/lib/cn';

describe('cn', () => {
  it('merges conditional and conflicting Tailwind classes', () => {
    const hiddenClass = '';

    expect(cn('px-2', hiddenClass, 'px-4')).toBe('px-4');
  });
});
