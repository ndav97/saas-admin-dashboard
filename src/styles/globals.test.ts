import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

describe('global viewport sizing', () => {
  it('does not impose a width floor that can overflow a 320 px viewport', () => {
    const globalStyles = readFileSync(
      resolve(process.cwd(), 'src/styles/globals.css'),
      'utf8',
    );
    const bodyDeclarations = new Map<string, string[]>();

    postcss.parse(globalStyles).walkRules('body', (rule) => {
      rule.walkDecls((declaration) => {
        const values = bodyDeclarations.get(declaration.prop) ?? [];
        values.push(declaration.value);
        bodyDeclarations.set(declaration.prop, values);
      });
    });

    expect(bodyDeclarations.get('min-height')).toContain('100vh');
    expect(bodyDeclarations.get('min-width') ?? []).not.toContain('320px');
  });
});
