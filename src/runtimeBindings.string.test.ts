import { expect, it } from 'bun:test';

import type { BindingExpression } from '@ankhorage/contracts';

import {
  resolveRuntimeBindingExpression,
  resolveRuntimeBindingExpressionSync,
} from './runtimeBindings';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter';

const literal = (value: boolean | null | number | string) =>
  ({ kind: 'literal', value }) satisfies BindingExpression;

const compose = (...parts: readonly BindingExpression[]) =>
  ({ kind: 'string', parts }) satisfies BindingExpression;

async function resolveBoth(
  expression: BindingExpression,
  context: Parameters<typeof resolveRuntimeBindingExpressionSync>[1] = {},
) {
  const sync = resolveRuntimeBindingExpressionSync(expression, context);
  expect(await resolveRuntimeBindingExpression(expression, context)).toEqual(sync);
  return sync;
}

it('concatenates string and finite number parts in order', async () => {
  expect(
    await resolveBoth(
      compose(literal('repo/'), { capability: 'context.owner' }, literal('-'), literal(2)),
      { context: { owner: 'acme' } },
    ),
  ).toBe('repo/acme-2');
});

it('resolves missing or null parts as missing instead of a misleading string', async () => {
  expect(
    await resolveBoth(compose(literal('a'), { capability: 'context.absent' })),
  ).toBeUndefined();
  expect(await resolveBoth(compose(literal('a'), literal(null)))).toBeUndefined();
  expect(
    await resolveBoth(compose(literal('a'), { capability: 'api.x', result: 'slot' }), {
      resultSlots: { slot: null },
    }),
  ).toBeUndefined();
});

it('does not coerce non-string operands and lets fallbacks recover a missing composition', async () => {
  expect(await resolveBoth(compose(literal('a'), literal(true)))).toBeUndefined();
  expect(
    await resolveBoth({
      fallback: literal('none'),
      kind: 'fallback',
      value: compose(literal('a'), { capability: 'context.absent' }),
    }),
  ).toBe('none');
});

it('composes recursively and resolves dynamic state paths from string parts', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { branches: { acme: 'main' } },
  });
  const path = compose(literal('branches.'), { capability: 'context.owner' });
  const context = { context: { owner: 'acme' }, stateAdapter };

  expect(await resolveBoth({ kind: 'state', path }, context)).toBe('main');
  expect(await resolveBoth(compose(literal('on '), { kind: 'state', path }), context)).toBe(
    'on main',
  );
  expect(await resolveBoth({ kind: 'state', path }, { ...context, context: {} })).toBeUndefined();
});

it('keeps existence and projection fallback semantics inside string parts', async () => {
  const projected = {
    fallbacks: { label: ['alt'] },
    fields: { label: 'name' },
    kind: 'project',
    source: {
      existence: [{ operator: 'exists', path: 'alt' }],
      kind: 'filter',
      rules: [],
      source: { capability: 'context.rows' },
    },
  } satisfies BindingExpression;
  const rows = [{ alt: 'Alternate', id: 'a' }, { name: 'Beta' }];

  expect(
    await resolveBoth(
      compose(literal('rows:'), { kind: 'transform', transforms: ['length'], value: projected }),
      { context: { rows } },
    ),
  ).toBe('rows:1');
});
