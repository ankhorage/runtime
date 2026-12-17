import { expect, it } from 'bun:test';

import type { BindingExpression, BindingValue } from '@ankhorage/contracts';

import {
  resolveRuntimeBindingExpression,
  resolveRuntimeBindingExpressionSync,
} from './runtimeBindings';

const selectOptions = {
  fields: { label: 'name', value: 'id' },
  kind: 'project',
  source: { capability: 'api.workspaces.list', path: 'items', result: 'workspaces' },
} satisfies BindingExpression;

const apiResult: BindingValue = {
  items: [{ id: 'a', ignored: true, name: 'Alpha' }, { id: 'b', name: 'Beta' }, { name: 'No id' }],
};

it('projects an API result slot into select options synchronously and asynchronously', async () => {
  const context = { resultSlots: { workspaces: apiResult } };
  const expected: BindingValue = [
    { label: 'Alpha', value: 'a' },
    { label: 'Beta', value: 'b' },
    { label: 'No id' },
  ];

  expect(resolveRuntimeBindingExpressionSync(selectOptions, context)).toEqual(expected);
  expect(await resolveRuntimeBindingExpression(selectOptions, context)).toEqual(expected);
});

it('projects nested paths and composes with filter sources', () => {
  const expression = {
    fields: { label: 'profile.title' },
    kind: 'project',
    source: {
      kind: 'filter',
      rules: [{ path: 'active', value: { kind: 'literal', value: true } }],
      source: { capability: 'context.rows' },
    },
  } satisfies BindingExpression;

  expect(
    resolveRuntimeBindingExpressionSync(expression, {
      context: {
        rows: [
          { active: true, profile: { title: 'One' } },
          { active: false, profile: { title: 'Two' } },
        ],
      },
    }),
  ).toEqual([{ label: 'One' }]);
});

it('resolves to undefined for unavailable or non-array sources so fallbacks keep working', async () => {
  const withFallback = {
    fallback: { kind: 'literal', value: [] },
    kind: 'fallback',
    value: selectOptions,
  } satisfies BindingExpression;

  expect(resolveRuntimeBindingExpressionSync(selectOptions, {})).toBeUndefined();
  expect(resolveRuntimeBindingExpressionSync(withFallback, {})).toEqual([]);
  expect(await resolveRuntimeBindingExpression(withFallback, {})).toEqual([]);
  expect(
    resolveRuntimeBindingExpressionSync(selectOptions, {
      resultSlots: { workspaces: { items: 'not-an-array' } },
    }),
  ).toBeUndefined();
  expect(
    resolveRuntimeBindingExpressionSync(selectOptions, {
      resultSlots: { workspaces: { items: [] } },
    }),
  ).toEqual([]);
});
