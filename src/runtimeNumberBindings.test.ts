import { expect, it } from 'bun:test';

import type { ComponentDataBindingRegistry } from '@ankhorage/contracts';

import { dispatchRuntimeComponentEvent, wrapRuntimeEventProps } from './runtimeActionRegistry';
import { composeRuntimeCapabilityExecutor } from './runtimeCapabilityExecutor';
import { resolveRuntimeNodeProps } from './runtimeNodeProps';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter';

const searchableSelectBindings: ComponentDataBindingRegistry = {
  'searchable-select': {
    componentId: 'searchable-select',
    events: {
      searchChange: [
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'catalog.search' },
              value: { capability: 'select.searchChange', path: 'payload.value' },
            },
          },
        },
        {
          target: {
            capability: 'discovery.search',
            input: {
              query: { capability: 'select.searchChange', path: 'payload.value' },
            },
          },
        },
      ],
    },
    props: {
      searchValue: { value: { capability: 'state.catalog', path: 'search' } },
    },
  },
};

it('persists a number-transformed field through the existing state.set capability', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const executeCapability = composeRuntimeCapabilityExecutor({
    apiCapabilityExecutor: () => Promise.resolve({ data: {}, ok: true as const }),
    stateAdapter,
  });
  const bindings: ComponentDataBindingRegistry = {
    'board-controls': {
      componentId: 'board-controls',
      events: {
        valueChange: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: { kind: 'literal', value: 'board.columns' },
                value: {
                  kind: 'transform',
                  transforms: ['trim', 'number'],
                  value: { capability: 'select.valueChange', path: 'payload.columns' },
                },
              },
            },
          },
        ],
      },
    },
  };

  const diagnostics = await dispatchRuntimeComponentEvent({
    dataBindings: bindings,
    event: {
      payload: { columns: ' 10 ' },
      sourceNodeId: 'board-controls',
      type: 'select.valueChange',
    },
    executeCapability,
    node: { id: 'board-controls', type: 'Select' },
  });

  expect(diagnostics).toEqual([]);
  expect(stateAdapter.get('board.columns')).toEqual({ data: 10, ok: true });
});

it('normalizes searchable Select queries for state and discovery bindings', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const discoveryInputs: unknown[] = [];
  const executeCapability = composeRuntimeCapabilityExecutor({
    apiCapabilityExecutor: () => Promise.resolve({ data: {}, ok: true as const }),
    capabilityExecutor: ({ capability, input }) => {
      if (capability === 'discovery.search') discoveryInputs.push(input);
      return Promise.resolve({ data: {}, ok: true as const });
    },
    stateAdapter,
  });
  const dispatchedEvents: Promise<unknown>[] = [];
  const wrappedProps = wrapRuntimeEventProps({
    dataBindings: searchableSelectBindings,
    disableActions: false,
    dispatchComponentEvent: (args) => {
      const dispatched = dispatchRuntimeComponentEvent({ ...args, executeCapability });
      dispatchedEvents.push(dispatched);
      return dispatched.then(() => undefined);
    },
    node: { id: 'searchable-select', type: 'Select' },
    props: {},
    resolveEventCapability: () => 'select.searchChange',
  });

  (wrappedProps.onSearchChange as (value: string) => void)('repositories');
  await Promise.all(dispatchedEvents);

  expect(stateAdapter.get('catalog.search')).toEqual({ data: 'repositories', ok: true });
  expect(discoveryInputs).toEqual([{ query: 'repositories' }]);
  expect(
    resolveRuntimeNodeProps({
      dataBindings: searchableSelectBindings,
      node: { id: 'searchable-select', type: 'Select' },
      stateAdapter,
    }).searchValue,
  ).toBe('repositories');
});
