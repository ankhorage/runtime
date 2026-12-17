import { expect, it } from 'bun:test';

import type { BindingExpression, BindingValue } from '@ankhorage/contracts';

import {
  resolveRuntimeBindingExpression,
  resolveRuntimeBindingExpressionSync,
} from './runtimeBindings';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter';

it('filters arrays with enabled conditional equality rules in synchronous and asynchronous resolution', async () => {
  const expression = {
    kind: 'filter',
    rules: [
      {
        path: 'canton',
        value: { capability: 'state.search', path: 'canton' },
        when: {
          operator: 'neq',
          source: { capability: 'state.search', path: 'canton' },
          value: { kind: 'literal', value: '' },
        },
      },
      { path: 'details.kind', value: { kind: 'literal', value: 'runtime' } },
    ],
    source: { capability: 'context.companies' },
  } satisfies BindingExpression;
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { search: { canton: 'ZH' } },
  });
  const context = {
    context: {
      companies: [
        { canton: 'ZH', details: { kind: 'runtime' }, id: 'first' },
        { canton: 'ZH', details: { kind: 'studio' }, id: 'second' },
        { details: { kind: 'runtime' }, id: 'missing-path' },
      ],
    },
    stateAdapter,
  };

  const expected = [{ canton: 'ZH', details: { kind: 'runtime' }, id: 'first' }];
  expect(resolveRuntimeBindingExpressionSync(expression, context)).toEqual(expected);
  expect(await resolveRuntimeBindingExpression(expression, context)).toEqual(expected);
});

it('preserves empty arrays and leaves sources unchanged when every filter rule is disabled', () => {
  const source = [{ id: 'first' }, { id: 'second' }];
  const disabledRule = {
    kind: 'filter',
    rules: [
      {
        path: 'id',
        value: { kind: 'literal', value: 'first' },
        when: {
          operator: 'eq',
          source: { kind: 'literal', value: false },
          value: { kind: 'literal', value: true },
        },
      },
    ],
    source: { kind: 'literal', value: source },
  } satisfies BindingExpression;

  expect(resolveRuntimeBindingExpressionSync(disabledRule, {})).toEqual(source);
  expect(
    resolveRuntimeBindingExpressionSync(
      { kind: 'filter', rules: [], source: { kind: 'literal', value: [] } },
      {},
    ),
  ).toEqual([]);
});

it('does not invoke a filtered source more than once', async () => {
  let calls = 0;
  const executeCapability = () => {
    calls += 1;
    return Promise.resolve({ data: [{ id: 'first' }, { id: 'second' }], ok: true as const });
  };

  expect(
    await resolveRuntimeBindingExpression(
      {
        kind: 'filter',
        rules: [{ path: 'id', value: { kind: 'literal', value: 'first' } }],
        source: { capability: 'companies.load' },
      },
      { executeCapability },
    ),
  ).toEqual([{ id: 'first' }]);
  expect(calls).toBe(1);
});

it('filters by enabled existence rules combined with equality rules in both resolution modes', async () => {
  const source = [
    { id: 'a', kind: 'x', note: 'n', details: { deleted: true } },
    { id: 'b', kind: 'x', details: {} },
    { id: 'c', kind: 'y', note: 'n', details: {} },
    { id: 'd', kind: 'x', note: 'n', details: {} },
  ];
  const expression = {
    kind: 'filter',
    existence: [
      { operator: 'exists', path: 'note' },
      { operator: 'notExists', path: 'details.deleted' },
      {
        operator: 'exists',
        path: 'missing',
        when: {
          operator: 'eq',
          source: { kind: 'literal', value: false },
          value: { kind: 'literal', value: true },
        },
      },
    ],
    rules: [{ path: 'kind', value: { kind: 'literal', value: 'x' } }],
    source: { capability: 'context.items' },
  } satisfies BindingExpression;
  const context = { context: { items: source } };

  const expected: BindingValue = [{ details: {}, id: 'd', kind: 'x', note: 'n' }];
  expect(resolveRuntimeBindingExpressionSync(expression, context)).toEqual(expected);
  expect(await resolveRuntimeBindingExpression(expression, context)).toEqual(expected);
});

it('resolves projection fallbacks in order and ignores unsafe or missing fallback paths', async () => {
  const expression = {
    fallbacks: { title: ['name', 'label'], safe: ['__proto__.polluted', 'constructor'] },
    fields: { safe: 'absent', title: 'title' },
    kind: 'project',
    source: { capability: 'context.items' },
  } satisfies BindingExpression;
  const context = {
    context: {
      items: [
        { label: 'l', name: 'n', title: 'primary' },
        { label: 'l', name: 'second' },
        { label: 'third' },
        {},
      ],
    },
  };

  const expected: BindingValue = [
    { title: 'primary' },
    { title: 'second' },
    { title: 'third' },
    {},
  ];
  expect(resolveRuntimeBindingExpressionSync(expression, context)).toEqual(expected);
  expect(await resolveRuntimeBindingExpression(expression, context)).toEqual(expected);
});

it('ignores inherited properties in existence rules and projection fallbacks in both resolution modes', async () => {
  const context = { context: { items: [{ id: 'a', name: 'n' }, { id: 'b' }] } };
  const existence = {
    kind: 'filter',
    existence: [
      { operator: 'exists', path: 'toString' },
      { operator: 'notExists', path: 'constructor' },
    ],
    rules: [],
    source: { capability: 'context.items' },
  } satisfies BindingExpression;
  const exists = {
    kind: 'filter',
    existence: [{ operator: 'exists', path: 'constructor' }],
    rules: [],
    source: { capability: 'context.items' },
  } satisfies BindingExpression;
  const fallbacks = {
    fallbacks: { title: ['toString', 'constructor', 'name'] },
    fields: { title: 'missing' },
    kind: 'project',
    source: { capability: 'context.items' },
  } satisfies BindingExpression;

  expect(resolveRuntimeBindingExpressionSync(existence, context)).toEqual([]);
  expect(await resolveRuntimeBindingExpression(existence, context)).toEqual([]);
  expect(resolveRuntimeBindingExpressionSync(exists, context)).toEqual([]);
  expect(await resolveRuntimeBindingExpression(exists, context)).toEqual([]);
  const expected: BindingValue = [{ title: 'n' }, {}];
  expect(resolveRuntimeBindingExpressionSync(fallbacks, context)).toEqual(expected);
  expect(await resolveRuntimeBindingExpression(fallbacks, context)).toEqual(expected);
});
