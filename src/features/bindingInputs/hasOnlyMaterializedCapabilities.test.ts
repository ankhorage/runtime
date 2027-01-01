import { describe, expect, it } from 'bun:test';

import { hasOnlyMaterializedCapabilities } from './hasOnlyMaterializedCapabilities.js';

describe('hasOnlyMaterializedCapabilities', () => {
  it('finds a nested capability reference that still needs execution', () => {
    const input = {
      value: {
        fields: { capability: { capability: 'api.items.list' } },
        kind: 'object',
      },
    } as const;

    expect(hasOnlyMaterializedCapabilities(input, () => false)).toBe(false);
    expect(hasOnlyMaterializedCapabilities(input, () => true)).toBe(true);
  });

  it('treats literal values as data', () => {
    const input = { value: { kind: 'literal', value: { capability: 'api.items.list' } } } as const;

    expect(hasOnlyMaterializedCapabilities(input, () => false)).toBe(true);
  });
});
