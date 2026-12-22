import { expect, it } from 'bun:test';

import type { ComponentDataBindingRegistry } from '@ankhorage/contracts';

import {
  createComponentEventFromHandlerArgs,
  dispatchRuntimeComponentEvent,
} from './runtimeActionRegistry';
import { composeRuntimeCapabilityExecutor } from './runtimeCapabilityExecutor';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter';

it('normalizes generic serializable scalar callbacks under payload.value', () => {
  for (const value of [0, false, '', null, 3] as const) {
    expect(
      createComponentEventFromHandlerArgs({
        eventName: 'indexChange',
        handlerArgs: [value],
        node: { id: 'control', type: 'Control' },
      }),
    ).toEqual({
      payload: { value },
      sourceNodeId: 'control',
      type: 'indexChange',
    });
  }
});

it('retains generic object payloads and rejects unsupported scalar callbacks', () => {
  expect(
    createComponentEventFromHandlerArgs({
      eventName: 'selectionChange',
      handlerArgs: [{ index: 0 }],
      node: { id: 'control', type: 'Control' },
    }).payload,
  ).toEqual({ index: 0 });

  for (const value of [undefined, Number.NaN, Number.POSITIVE_INFINITY, 1n, () => 0]) {
    expect(
      createComponentEventFromHandlerArgs({
        eventName: 'indexChange',
        handlerArgs: [value],
        node: { id: 'control', type: 'Control' },
      }).payload,
    ).toEqual({});
  }
});

it('resolves generic scalar callbacks through the existing capability binding path', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const dataBindings: ComponentDataBindingRegistry = {
    control: {
      componentId: 'control',
      events: {
        indexChange: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: { kind: 'literal', value: 'selectedIndex' },
                value: { capability: 'control.indexChange', path: 'payload.value' },
              },
            },
          },
        ],
      },
    },
  };
  const event = createComponentEventFromHandlerArgs({
    capability: 'control.indexChange',
    eventName: 'indexChange',
    handlerArgs: [0],
    node: { id: 'control', type: 'Control' },
  });

  const diagnostics = await dispatchRuntimeComponentEvent({
    dataBindings,
    event,
    eventName: 'indexChange',
    executeCapability: composeRuntimeCapabilityExecutor({ stateAdapter }),
    node: { id: 'control', type: 'Control' },
    stateAdapter,
  });

  expect(diagnostics).toEqual([]);
  expect(stateAdapter.get('selectedIndex')).toEqual({ data: 0, ok: true });
});
