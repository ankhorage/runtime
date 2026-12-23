import { expect, it } from 'bun:test';

import type { UiComponentMeta } from '@ankhorage/contracts';

import {
  createComponentEventFromHandlerArgs,
  dispatchRuntimeComponentEvent,
} from '../../runtimeActionRegistry.js';
import type { RuntimeCapabilityExecutionArgs } from '../../runtimeBindings.js';

import { isPayloadlessComponentEvent } from './isPayloadlessComponentEvent.js';

const node = { id: 'control', type: 'Control' };

const createPayload = (value: unknown, eventName = 'valueChange') =>
  createComponentEventFromHandlerArgs({ eventName, handlerArgs: [value], node }).payload;

it('omits undefined object properties without mutating the callback value', () => {
  const entry = { cleared: undefined, kept: 0 };
  const value = {
    empty: '',
    flag: false,
    list: [entry],
    nothing: null,
    removed: undefined,
  };

  expect(createPayload(value)).toStrictEqual({
    value: { empty: '', flag: false, list: [{ kept: 0 }], nothing: null },
  });
  expect(Object.hasOwn(value, 'removed')).toBe(true);
  expect(Object.hasOwn(entry, 'cleared')).toBe(true);
  expect(createPayload({ id: 'a', removed: undefined }, 'selectionChange')).toStrictEqual({
    id: 'a',
  });
});

it('retains array entries, unsupported objects, functions and cycles', () => {
  const date = new Date(0);
  const callback = () => undefined;
  const cyclic: Record<string, unknown> = {};
  cyclic.self = cyclic;
  const value = { callback, cyclic, date, list: [undefined, callback] };

  expect(createPayload(value).value).toBe(value);
});

it('still rejects unsupported values at binding validation', async () => {
  for (const value of [{ list: [undefined] }, { callback: () => undefined }]) {
    const inputs: unknown[] = [];
    const executeCapability = ({ capability, input }: RuntimeCapabilityExecutionArgs) => {
      if (capability === 'host.record') inputs.push(input);
      return Promise.resolve({ data: null, ok: true as const });
    };
    await dispatchRuntimeComponentEvent({
      dataBindings: {
        control: {
          componentId: 'control',
          events: {
            valueChange: [
              {
                target: {
                  capability: 'host.record',
                  input: { value: { capability: 'control.valueChange', path: 'payload.value' } },
                },
              },
            ],
          },
        },
      },
      event: createComponentEventFromHandlerArgs({
        capability: 'control.valueChange',
        eventName: 'valueChange',
        handlerArgs: [value],
        node,
      }),
      eventName: 'valueChange',
      executeCapability,
      node,
    });

    // The unserializable event never resolves into an input value.
    expect(inputs).toStrictEqual([{}]);
  }
});

it('treats only explicitly empty field declarations as payloadless', () => {
  const meta = (overrides: Partial<UiComponentMeta>): UiComponentMeta => ({
    allowedChildren: [],
    category: 'component',
    directManifestNode: true,
    name: 'Control',
    props: {},
    ...overrides,
  });
  const event = { eventType: 'control.press', label: 'Press' };
  const fields = [{ path: 'value', type: 'string' as const }];

  expect(isPayloadlessComponentEvent(undefined, 'press')).toBe(false);
  expect(isPayloadlessComponentEvent(meta({ events: { press: event } }), 'press')).toBe(false);
  expect(
    isPayloadlessComponentEvent(
      meta({ bindings: { events: { press: { payload: { eventType: 'x', fields: [] } } } } }),
      'press',
    ),
  ).toBe(true);
  expect(
    isPayloadlessComponentEvent(
      meta({
        bindings: { events: { press: { payload: { eventType: 'x', fields } } } },
        events: { press: { ...event, payloadFields: [] } },
      }),
      'press',
    ),
  ).toBe(false);
});
