import { expect, it } from 'bun:test';

import type {
  BindingExpression,
  BindingInvocation,
  BindingValue,
  ComponentDataBindingRegistry,
} from '@ankhorage/contracts';

import { dispatchRuntimeComponentEvent } from './runtimeActionRegistry.js';
import {
  createRuntimeEventOperationLifecycle,
  type RuntimeEventOperationState,
} from './runtimeEventOperationLifecycle.js';

const node = { id: 'submit', type: 'Button' };

it('executes a collection write in item order after its preceding result and retains partial outcomes', async () => {
  const calls: unknown[] = [];
  const writes: unknown[] = [];

  await dispatchRuntimeComponentEvent({
    dataBindings: collectionBindings(
      { capability: 'api.reports.create', path: 'items', result: 'report' },
      { capability: 'api.reports.create', result: 'report' },
      true,
    ),
    event: { payload: {}, sourceNodeId: node.id, type: 'press' },
    eventName: 'press',
    executeCapability: createPartialExecutor(calls),
    node,
    writeResultSlot: (slot, value) => writes.push([slot, value]),
  });

  expect(calls).toEqual([
    ['api.reports.create', undefined],
    ['api.media.create', { destinationIndex: 0, itemId: 'one', reportId: 'report-1' }],
    ['api.media.create', { destinationIndex: 1, itemId: 'two', reportId: 'report-1' }],
    ['api.media.create', { destinationIndex: 2, itemId: 'three', reportId: 'report-1' }],
  ]);
  expect(writes).toEqual([
    ['report', undefined],
    ['report', { id: 'report-1', items: [{ id: 'one' }, { id: 'two' }, { id: 'three' }] }],
    ['mediaLinks', undefined],
    [
      'mediaLinks',
      {
        outcomes: [
          { index: 0, item: { id: 'one' }, result: { id: 'saved-one' }, status: 'success' },
          {
            error: { details: { rejectedRows: [2] } },
            index: 1,
            item: { id: 'two' },
            status: 'error',
          },
          { index: 2, item: { id: 'three' }, result: { id: 'saved-three' }, status: 'success' },
        ],
        source: 'resolved',
        status: 'partial',
      },
    ],
  ]);
});

it('completes an empty selection and rejects an invalid selection without item writes', async () => {
  const calls: string[] = [];
  const writes: unknown[] = [];
  const dispatch = (source: BindingValue) =>
    dispatchRuntimeComponentEvent({
      dataBindings: collectionBindings({ kind: 'literal', value: source }),
      event: { payload: {}, sourceNodeId: node.id, type: 'press' },
      eventName: 'press',
      executeCapability: ({ capability }) => {
        calls.push(capability);
        return Promise.resolve({ data: {}, ok: true });
      },
      node,
      writeResultSlot: (slot, value) => writes.push([slot, value]),
    });

  await dispatch([]);
  await dispatch('not-an-array');
  await dispatchRuntimeComponentEvent({
    dataBindings: collectionBindings({ capability: 'api.selection', result: 'selection' }),
    event: { payload: {}, sourceNodeId: node.id, type: 'press' },
    eventName: 'press',
    executeCapability: ({ capability }) => {
      calls.push(capability);
      return Promise.resolve({ data: {}, ok: true });
    },
    node,
    writeResultSlot: (slot, value) => writes.push([slot, value]),
  });

  expect(calls).toEqual([]);
  expect(writes).toEqual([
    ['mediaLinks', undefined],
    ['mediaLinks', { outcomes: [], source: 'empty', status: 'empty' }],
    ['mediaLinks', undefined],
    ['mediaLinks', { outcomes: [], source: 'invalid', status: 'error' }],
    ['mediaLinks', undefined],
    ['mediaLinks', { outcomes: [], source: 'missing', status: 'error' }],
  ]);
});

it('retains an unknown dispatched item and unattempted retry inputs after a lost response', async () => {
  const writes: unknown[] = [];
  const states: RuntimeEventOperationState[] = [];

  await dispatchRuntimeComponentEvent({
    dataBindings: collectionBindings({ kind: 'literal', value: [{ id: 'one' }, { id: 'two' }] }),
    event: { payload: {}, sourceNodeId: node.id, type: 'press' },
    eventName: 'press',
    eventOperationLifecycle: createRuntimeEventOperationLifecycle((state) => states.push(state)),
    executeCapability: ({ capability }) =>
      capability === 'api.media.create'
        ? Promise.reject(new Error('response lost'))
        : Promise.resolve({ data: {}, ok: true }),
    node,
    writeResultSlot: (slot, value) => writes.push([slot, value]),
  });

  expect(writes.at(-1)).toEqual([
    'mediaLinks',
    {
      outcomes: [
        { index: 0, item: { id: 'one' }, status: 'unknown' },
        { index: 1, item: { id: 'two' }, status: 'unattempted' },
      ],
      source: 'resolved',
      status: 'error',
    },
  ]);
  expect(states.at(-1)).toMatchObject({ loading: false, status: 'error' });
});

it('allows an authored remaining-item selection to retry only its retained unattempted item', async () => {
  const inputs: unknown[] = [];

  await dispatchRuntimeComponentEvent({
    dataBindings: collectionBindings({ kind: 'literal', value: [{ id: 'two' }] }),
    event: { payload: {}, sourceNodeId: node.id, type: 'press' },
    eventName: 'press',
    executeCapability: ({ capability, input }) => {
      if (capability === 'api.media.create') inputs.push(input);
      return Promise.resolve({ data: { id: 'saved-two' }, ok: true });
    },
    node,
  });

  expect(inputs).toEqual([{ itemId: 'two', reportId: undefined }]);
});

it('cancels stale collection writes without replacing their aggregate result', async () => {
  const controller = new AbortController();
  const writes: unknown[] = [];

  await dispatchRuntimeComponentEvent({
    dataBindings: collectionBindings({ kind: 'literal', value: [{ id: 'one' }, { id: 'two' }] }),
    event: { payload: {}, sourceNodeId: node.id, type: 'press' },
    eventName: 'press',
    executeCapability: ({ capability }) => {
      if (capability === 'api.media.create') controller.abort();
      return Promise.resolve({ data: { id: 'saved' }, ok: true });
    },
    node,
    signal: controller.signal,
    writeResultSlot: (slot, value) => writes.push([slot, value]),
  });

  expect(writes).toEqual([['mediaLinks', undefined]]);
});

function collectionBindings(
  source: BindingExpression,
  preceding?: BindingInvocation,
  includeIndex = false,
): ComponentDataBindingRegistry {
  return {
    submit: {
      componentId: 'submit',
      events: {
        press: [
          ...(preceding === undefined ? [] : [{ target: preceding }]),
          {
            target: {
              item: {
                capability: 'api.media.create',
                input: {
                  ...(includeIndex
                    ? { destinationIndex: { capability: 'runtime.repeat.index' } }
                    : {}),
                  itemId: { capability: 'runtime.repeat.item', path: 'id' },
                  reportId: { capability: 'api.reports.create', path: 'id', result: 'report' },
                },
              },
              result: 'mediaLinks',
              source,
            },
          },
        ],
      },
    },
  } satisfies ComponentDataBindingRegistry;
}

function createPartialExecutor(calls: unknown[]) {
  return ({ capability, input }: { readonly capability: string; readonly input?: unknown }) => {
    calls.push([capability, input]);
    if (capability === 'api.reports.create')
      return Promise.resolve({
        data: { id: 'report-1', items: [{ id: 'one' }, { id: 'two' }, { id: 'three' }] },
        ok: true as const,
      });
    if (isItemInput(input, 'two'))
      return Promise.resolve({
        diagnostics: [{ code: 'rejected', message: 'private', severity: 'error' as const }],
        failureDetail: { rejectedRows: [2] },
        ok: false as const,
      });
    return Promise.resolve({ data: { id: `saved-${itemId(input)}` }, ok: true as const });
  };
}

function isItemInput(input: unknown, expectedId: string): boolean {
  return itemId(input) === expectedId;
}

function itemId(input: unknown): string | undefined {
  return typeof input === 'object' && input !== null && 'itemId' in input
    ? String(input.itemId)
    : undefined;
}
