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

function resolveStringTransform(
  value: BindingValue,
  transforms: readonly ('number' | 'string' | 'trim' | 'uppercase')[] = ['string'],
): BindingValue | undefined {
  return resolveRuntimeBindingExpressionSync(
    { kind: 'transform', transforms, value: { kind: 'literal', value } },
    {},
  );
}

it('converts finite numbers to strings and preserves strings unchanged', () => {
  expect(resolveStringTransform(42)).toBe('42');
  expect(resolveStringTransform(-1.25)).toBe('-1.25');
  expect(resolveStringTransform(0)).toBe('0');
  expect(resolveStringTransform(' kept ')).toBe(' kept ');
  expect(resolveStringTransform('')).toBe('');
});

it('rejects unsupported string transform values without implicit coercion', () => {
  for (const value of [
    Number.NaN,
    Number.POSITIVE_INFINITY,
    null,
    true,
    ['a'],
    { meal: 'Breakfast' },
  ]) {
    expect(resolveStringTransform(value)).toBeUndefined();
  }
});

it('composes the string transform with other transforms in authored order', () => {
  expect(resolveStringTransform(7, ['string', 'uppercase'])).toBe('7');
  expect(resolveStringTransform('12', ['number', 'string'])).toBe('12');
  expect(resolveStringTransform(' 5 ', ['trim', 'number', 'string'])).toBe('5');
  expect(resolveStringTransform(5, ['string', 'trim', 'number'])).toBe(5);
});
