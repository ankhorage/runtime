import { expect, it } from 'bun:test';

import type { BindingValue } from '@ankhorage/contracts';

import { resolveRuntimeBindingExpressionSync } from './runtimeBindings';

function resolveNumberTransform(
  value: BindingValue,
  transforms: readonly ('number' | 'trim')[] = ['number'],
): BindingValue | undefined {
  return resolveRuntimeBindingExpressionSync(
    { kind: 'transform', transforms, value: { kind: 'literal', value } },
    {},
  );
}

it('derives lengths from arrays and strings in authored transform order', () => {
  expect(
    resolveRuntimeBindingExpressionSync(
      {
        kind: 'transform',
        transforms: ['trim', 'length'],
        value: { kind: 'literal', value: ' meal ' },
      },
      {},
    ),
  ).toBe(4);
  expect(
    resolveRuntimeBindingExpressionSync(
      {
        kind: 'transform',
        transforms: ['length'],
        value: { kind: 'literal', value: ['Breakfast', 'Lunch'] },
      },
      {},
    ),
  ).toBe(2);
  expect(
    resolveRuntimeBindingExpressionSync(
      {
        kind: 'transform',
        transforms: ['length'],
        value: { kind: 'literal', value: { meal: 'Breakfast' } },
      },
      {},
    ),
  ).toBeUndefined();
});

it('converts finite numeric field values in authored transform order', () => {
  expect(resolveNumberTransform('10')).toBe(10);
  expect(resolveNumberTransform('-1.25')).toBe(-1.25);
  expect(resolveNumberTransform(' 13 ', ['trim', 'number'])).toBe(13);
});

it('rejects empty, malformed, and non-finite numeric transform values', () => {
  for (const value of ['', '   ', '10x13', 'Infinity', Number.POSITIVE_INFINITY]) {
    expect(resolveNumberTransform(value)).toBeUndefined();
  }
});
