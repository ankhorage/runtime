import type {
  BindingExpression,
  BindingValue,
  ComponentDataBindingRegistry,
  ScreenSpec,
  UiNode,
} from '@ankhorage/contracts';
import { expect, it } from 'bun:test';

import { dispatchRuntimeComponentEvent } from './runtimeActionRegistry';
import {
  executeRuntimeBindingInvocation,
  resolveRuntimeBindingExpression,
  resolveRuntimeBindingExpressionSync,
} from './runtimeBindings';
import { resolveRuntimeRepeatItemsAsync } from './runtimeRepeat';
import { executeRuntimeScreenOperationLoaders } from './runtimeScreenLoaders';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter';

const node: UiNode = { id: 'root', type: 'View' };

function resolveNumberTransform(
  value: BindingValue,
  transforms: readonly ('number' | 'trim')[] = ['number'],
): BindingValue | undefined {
  return resolveRuntimeBindingExpressionSync(
    { kind: 'transform', transforms, value: { kind: 'literal', value } },
    {},
  );
}

it('resolves literals, nested values, transforms, fallbacks, and readable capability paths', async () => {
  const expression: BindingExpression = {
    kind: 'object',
    fields: {
      fallback: {
        fallback: { capability: 'context.missing' },
        kind: 'fallback',
        value: { kind: 'literal', value: 'fallback' },
      },
      values: {
        items: [
          { capability: 'context.user', path: 'name' },
          {
            kind: 'transform',
            transforms: ['trim', 'uppercase'],
            value: { kind: 'literal', value: ' hi ' },
          },
        ],
        kind: 'array',
      },
    },
  };
  expect(
    await resolveRuntimeBindingExpression(expression, { context: { user: { name: 'Ada' } } }),
  ).toEqual({
    fallback: 'fallback',
    values: ['Ada', 'HI'],
  });
});

it('resolves dynamic state paths synchronously and asynchronously from the binding context', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { repositoryBranches: { acme: { branch: 'main' } } },
  });
  const expression: BindingExpression = {
    kind: 'state',
    path: {
      items: [
        { kind: 'literal', value: 'repositoryBranches' },
        { capability: 'context.repository', path: 'key' },
        { kind: 'literal', value: 'branch' },
      ],
      kind: 'array',
    },
  };
  const context = { context: { repository: { key: 'acme' } }, stateAdapter };

  expect(resolveRuntimeBindingExpressionSync(expression, context)).toBe('main');
  expect(await resolveRuntimeBindingExpression(expression, context)).toBe('main');
});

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

it('evaluates closed lookups by primitive identity with nested results and an unknown fallback', async () => {
  const expression: BindingExpression = {
    cases: [
      { key: 1, value: { kind: 'literal', value: 'number' } },
      {
        key: '1',
        value: {
          kind: 'object',
          fields: {
            label: {
              kind: 'transform',
              transforms: ['uppercase'],
              value: { kind: 'literal', value: 'master' },
            },
          },
        },
      },
      { key: true, value: { kind: 'array', items: [{ kind: 'literal', value: 'detail' }] } },
      { key: null, value: { kind: 'literal', value: 'empty' } },
    ],
    fallback: { kind: 'literal', value: 'unknown' },
    kind: 'lookup',
    source: { capability: 'host.currentRoute', path: 'pane' },
  };

  expect(
    await resolveRuntimeBindingExpression(expression, {
      capabilityValues: { 'host.currentRoute': { pane: '1' } },
    }),
  ).toEqual({ label: 'MASTER' });
  expect(
    resolveRuntimeBindingExpressionSync(expression, {
      capabilityValues: { 'host.currentRoute': { pane: true } },
    }),
  ).toEqual(['detail']);
  expect(
    resolveRuntimeBindingExpressionSync(expression, {
      capabilityValues: { 'host.currentRoute': { pane: 1 } },
    }),
  ).toBe('number');
  expect(
    resolveRuntimeBindingExpressionSync(expression, {
      capabilityValues: { 'host.currentRoute': { pane: null } },
    }),
  ).toBe('empty');
  expect(
    resolveRuntimeBindingExpressionSync(expression, {
      capabilityValues: { 'host.currentRoute': { pane: false } },
    }),
  ).toBe('unknown');
});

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

it('resolves canonical emitted capability event DTOs without an event pseudo-namespace', () => {
  const resolveEventValue = (capability: `${string}.${string}`, path: string) =>
    resolveRuntimeBindingExpressionSync(
      { capability, path },
      {
        event: {
          payload: {
            nested: { value: capability },
          },
          sourceNodeId: 'source',
          type: capability,
        },
      },
    );

  expect(resolveEventValue('button.press', 'payload.nested.value')).toBe('button.press');
  expect(resolveEventValue('signInForm.submit', 'payload.nested.value')).toBe('signInForm.submit');
  expect(resolveEventValue('collection.itemPress', 'payload.nested.value')).toBe(
    'collection.itemPress',
  );
  expect(
    resolveRuntimeBindingExpressionSync(
      { capability: 'radioGroup.valueChange', path: 'payload.value' },
      {
        event: {
          payload: { value: 'flop' },
          sourceNodeId: 'radio-group',
          type: 'radioGroup.valueChange',
        },
      },
    ),
  ).toBe('flop');
  expect(
    resolveRuntimeBindingExpressionSync(
      { capability: 'event.submit', path: 'payload.nested.value' },
      {
        event: {
          payload: { nested: { value: 'not-readable' } },
          sourceNodeId: 'source',
          type: 'signInForm.submit',
        },
      },
    ),
  ).toBeUndefined();
});

it('stores named invocation results and reads them without executing again', async () => {
  const slots: Record<string, BindingValue | undefined> = {};
  let calls = 0;
  const executeCapability = () => {
    calls += 1;
    return Promise.resolve({ data: { result: { id: 'first' } }, ok: true as const });
  };
  await executeRuntimeBindingInvocation(
    { capability: 'products.load', result: 'loaded' },
    {
      executeCapability,
      resultSlots: slots,
      writeResultSlot: (slot, value) => {
        if (slot === 'loaded') slots.loaded = value;
      },
    },
    { node },
  );
  expect(
    resolveRuntimeBindingExpressionSync(
      { capability: 'products.load', path: 'result.id', result: 'loaded' },
      { resultSlots: slots },
    ),
  ).toBe('first');
  expect(calls).toBe(1);
});

it('keeps distinct slots for repeated calls to the same capability', async () => {
  const slots: Record<string, BindingValue | undefined> = {};
  let calls = 0;
  const executeCapability = () => Promise.resolve({ data: { call: ++calls }, ok: true as const });
  const context = {
    executeCapability,
    resultSlots: slots,
    writeResultSlot: (slot: string, value: BindingValue | undefined) => {
      if (slot === 'one') slots.one = value;
      if (slot === 'two') slots.two = value;
    },
  };
  await executeRuntimeBindingInvocation({ capability: 'products.load', result: 'one' }, context, {
    node,
  });
  await executeRuntimeBindingInvocation({ capability: 'products.load', result: 'two' }, context, {
    node,
  });
  expect(slots).toEqual({ one: { call: 1 }, two: { call: 2 } });
});

it('uses capability invocation for events, repeats, and screen loaders', async () => {
  const slots: Record<string, BindingValue | undefined> = {};
  const executeCapability = ({ capability }: { readonly capability: string }) =>
    Promise.resolve({
      data: capability === 'items.read' ? [{ id: 'a' }] : { ok: true },
      ok: true as const,
    });
  const bindings: ComponentDataBindingRegistry = {
    root: {
      componentId: 'root',
      events: { press: [{ target: { capability: 'form.submit', result: 'submission' } }] },
    },
  };
  await dispatchRuntimeComponentEvent({
    dataBindings: bindings,
    event: { payload: {}, sourceNodeId: 'root', type: 'button.press' },
    executeCapability,
    node,
    resultSlots: slots,
    writeResultSlot: (slot, value) => {
      if (slot === 'submission') slots.submission = value;
    },
  });
  const repeat = await resolveRuntimeRepeatItemsAsync(
    { source: { capability: 'items.read' } },
    { executeCapability, node },
  );
  const screen = {
    id: 'screen',
    name: 'Screen',
    root: node,
    dataLoaders: [{ capability: 'items.read', result: 'items' }],
  } as ScreenSpec;
  const loaders = await executeRuntimeScreenOperationLoaders({
    executeCapability,
    loaders: screen.dataLoaders ?? [],
    screen,
  });
  expect(slots.submission).toEqual({ ok: true });
  expect(repeat.items).toEqual([{ id: 'a' }]);
  expect(loaders.resultSlots.items).toEqual([{ id: 'a' }]);
});
