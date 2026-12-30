import { describe, expect, test } from 'bun:test';

import type {
  BindingFederatedSearch,
  BindingSearchResult,
  BindingValue,
  ComponentDataBindingRegistry,
} from '@ankhorage/contracts';

import {
  createRuntimeActionRegistry,
  type RuntimeComponentEventDispatchArgs,
} from '../../runtimeActionRegistry.js';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
} from '../../runtimeBindings.js';

const search: BindingFederatedSearch = {
  filters: { canton: { capability: 'context.canton' } },
  identity: { field: 'uid', normalize: { remove: ['-', '.'], transforms: ['uppercase'] } },
  query: { capability: 'context.query' },
  result: 'companies',
  rules: [
    {
      id: 'identifier',
      normalize: { remove: ['.', '-', ' '], transforms: ['uppercase'] },
      pattern: 'CHE\\d{9}',
      providers: [
        {
          capability: 'api.registry.lookup',
          fields: { name: 'label', uid: 'uid' },
          filters: { canton: 'canton' },
          id: 'registry',
          input: { uid: { capability: 'runtime.search.query' } },
        },
      ],
    },
    {
      id: 'name',
      normalize: { transforms: ['trim'] },
      providers: [
        {
          capability: 'api.registry.search',
          fields: { city: 'city', name: 'label', uid: 'uid' },
          filters: { canton: 'canton' },
          id: 'registry',
          input: { name: { capability: 'runtime.search.query' } },
          items: 'results',
          pagination: { input: 'page', kind: 'page', start: 1 },
        },
        {
          capability: 'api.graph.search',
          fields: { city: 'place', name: 'title', uid: 'id', website: 'url' },
          id: 'graph',
          input: { text: { capability: 'runtime.search.query' } },
          items: 'results',
          pagination: { input: 'after', kind: 'cursor', next: 'next' },
        },
      ],
    },
  ],
};

interface Call {
  readonly args: RuntimeCapabilityExecutionArgs;
  readonly settle: (result: RuntimeCapabilityExecutionResult) => void;
}

/*** Drives one search binding through the action registry with a controllable capability port. */
function createHarness() {
  const calls: Call[] = [];
  const slots = new Map<string, BindingValue | undefined>();
  const dataBindings: ComponentDataBindingRegistry = {
    list: { componentId: 'list', events: { end: [{ target: { continueSearch: 'companies' } }] } },
    input: { componentId: 'input', events: { submit: [{ target: search }] } },
  };
  const registry = createRuntimeActionRegistry({
    dataBindings,
    executeCapability: (args) =>
      new Promise((settle) => {
        calls.push({ args, settle });
      }),
    writeResultSlot: (slot, value) => {
      slots.set(slot, value);
    },
  });
  const dispatch = (id: string, eventName: string, context: Record<string, unknown> = {}) => {
    const args: RuntimeComponentEventDispatchArgs = {
      context,
      event: { payload: {}, sourceNodeId: id, type: eventName },
      node: { id, type: 'Node' },
    };
    return registry.dispatchComponentEvent(args);
  };
  return {
    calls,
    end: () => dispatch('list', 'end'),
    result: () => slots.get('companies') as unknown as BindingSearchResult,
    submit: (query: string, canton = '') => dispatch('input', 'submit', { canton, query }),
  };
}

/*** Lets queued dispatch continuations run. */
function flushAsync(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

const page = (results: readonly BindingValue[], next?: string) =>
  ({ data: { results, ...(next === undefined ? {} : { next }) }, ok: true }) as const;

describe('federated search', () => {
  test('routes a normalized identifier to the matching rule only', async () => {
    const harness = createHarness();
    void harness.submit('che-123.456.789');
    await flushAsync();

    expect(harness.calls.map(({ args }) => [args.capability, args.input])).toEqual([
      ['api.registry.lookup', { uid: 'CHE123456789' }],
    ]);
    harness.calls[0]?.settle({ data: [], ok: true });
    await flushAsync();
    expect(harness.result()).toMatchObject({
      hasMore: false,
      ruleId: 'identifier',
      status: 'empty',
    });
  });

  test('merges two providers by identity with priority and provenance', async () => {
    const harness = createHarness();
    void harness.submit('  acme ');
    await flushAsync();
    expect(harness.result()).toMatchObject({ items: [], query: 'acme', status: 'loading' });

    harness.calls[1]?.settle(
      page([
        { id: 'che1', place: 'Bern', title: 'Graph name', url: 'https://acme.example' },
        { id: 'CHE2', title: 'Second' },
      ]),
    );
    await flushAsync();
    expect(harness.result().status).toBe('loading');
    expect(harness.result().items.map(({ identity }) => identity)).toEqual(['CHE1', 'CHE2']);

    harness.calls[0]?.settle(page([{ city: null, label: 'Acme AG', uid: 'CHE-1' }]));
    await flushAsync();

    expect(harness.result().status).toBe('success');
    expect(harness.result().items).toEqual([
      {
        identity: 'CHE1',
        sources: ['registry', 'graph'],
        value: { city: 'Bern', name: 'Acme AG', uid: 'CHE-1', website: 'https://acme.example' },
      },
      { identity: 'CHE2', sources: ['graph'], value: { name: 'Second', uid: 'CHE2' } },
    ]);
  });
});

describe('federated search continuation', () => {
  test('appends real next pages once and ends per provider', async () => {
    const harness = createHarness();
    void harness.submit('acme');
    await flushAsync();
    harness.calls[0]?.settle(page([{ label: 'One', uid: '1' }]));
    harness.calls[1]?.settle(page([{ id: '2', title: 'Two' }], 'cursor-2'));
    await flushAsync();
    expect(harness.result().hasMore).toBe(true);

    void harness.end();
    void harness.end();
    await flushAsync();
    expect(harness.calls.slice(2).map(({ args }) => args.input)).toEqual([
      { name: 'acme', page: 2 },
      { after: 'cursor-2', text: 'acme' },
    ]);
    expect(harness.result()).toMatchObject({ status: 'loading' });
    expect(harness.result().items).toHaveLength(2);

    harness.calls[2]?.settle(page([]));
    harness.calls[3]?.settle(
      page([
        { id: '1', title: 'Other', url: 'https://one.example' },
        { id: '3', title: 'Three' },
      ]),
    );
    await flushAsync();

    expect(harness.result()).toMatchObject({ hasMore: false, status: 'success' });
    expect(harness.result().items.map(({ value }) => value.name)).toEqual(['One', 'Two', 'Three']);
    expect(harness.result().items[0]?.value.website).toBe('https://one.example');

    await harness.end();
    expect(harness.calls).toHaveLength(4);
  });
});

describe('federated search partial failure', () => {
  test('keeps completed results on a partial failure and retries only on continuation', async () => {
    const harness = createHarness();
    void harness.submit('acme');
    await flushAsync();
    harness.calls[0]?.settle(page([{ label: 'One', uid: '1' }]));
    harness.calls[1]?.settle({ diagnostics: [], ok: false });
    await flushAsync();

    expect(harness.calls).toHaveLength(2);
    expect(harness.result()).toMatchObject({ hasMore: true, status: 'partial' });
    expect(harness.result().providers[1]).toEqual({
      hasMore: true,
      provider: 'graph',
      status: 'error',
    });
    expect(harness.result().items).toHaveLength(1);

    void harness.end();
    await flushAsync();
    expect(harness.calls[3]?.args.input).toEqual({ text: 'acme' });
  });
});

describe('federated search query identity', () => {
  test('discards stale responses of an earlier query or filter state', async () => {
    const harness = createHarness();
    void harness.submit('old');
    await flushAsync();
    void harness.submit('old', 'BE');
    await flushAsync();

    expect(harness.calls[0]?.args.signal?.aborted).toBe(true);
    expect(harness.calls.slice(2).map(({ args }) => args.input)).toEqual([
      { canton: 'BE', name: 'old', page: 1 },
    ]);
    harness.calls[2]?.settle(page([{ label: 'New', uid: '2' }]));
    await flushAsync();
    harness.calls[0]?.settle(page([{ label: 'Stale', uid: '1' }]));
    harness.calls[1]?.settle(page([{ id: '3', title: 'Stale' }]));
    await flushAsync();

    expect(harness.result().items.map(({ value }) => value.name)).toEqual(['New']);
    expect(harness.result().status).toBe('partial');
    expect(harness.result().providers[1]).toEqual({
      hasMore: false,
      provider: 'graph',
      reason: 'unsupported-filter',
      status: 'skipped',
    });
  });
});

describe('federated search reset', () => {
  test('clears to idle for a blank query and dispatches nothing', async () => {
    const harness = createHarness();
    void harness.submit('acme');
    await flushAsync();
    await harness.submit('   ');
    harness.calls[0]?.settle(page([{ label: 'Stale', uid: '1' }]));
    await flushAsync();
    await harness.end();

    expect(harness.calls).toHaveLength(2);
    expect(harness.result()).toEqual({
      hasMore: false,
      items: [],
      providers: [],
      query: '   ',
      status: 'idle',
    });
  });

  test('does not repeat an identical query that is still in flight', async () => {
    const harness = createHarness();
    void harness.submit('acme');
    await flushAsync();
    await harness.submit('acme ');

    expect(harness.calls).toHaveLength(2);
  });
});
