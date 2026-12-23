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

  const binding = (bindingFields: [] | typeof fields) => ({
    events: { press: { payload: { eventType: 'control.press', fields: bindingFields } } },
  });
  const isPayloadless = (overrides: Partial<UiComponentMeta>) =>
    isPayloadlessComponentEvent(meta(overrides), 'press');
  const empty = { press: { ...event, payloadFields: [] } };

  // Explicitly empty event declarations, with or without generated binding metadata.
  expect(isPayloadless({ events: empty })).toBe(true);
  expect(isPayloadless({ bindings: binding([]), events: empty })).toBe(true);
  // Binding-only contracts.
  expect(isPayloadless({ bindings: binding([]) })).toBe(true);
  expect(isPayloadless({ bindings: binding(fields) })).toBe(false);
  // Unspecified event fields, including a binding list defaulted to empty.
  expect(isPayloadlessComponentEvent(undefined, 'press')).toBe(false);
  expect(isPayloadless({})).toBe(false);
  expect(isPayloadless({ events: { press: event } })).toBe(false);
  expect(isPayloadless({ bindings: binding([]), events: { press: event } })).toBe(false);
  // Non-empty or conflicting declarations.
  expect(isPayloadless({ events: { press: { ...event, payloadFields: fields } } })).toBe(false);
  expect(isPayloadless({ bindings: binding(fields), events: empty })).toBe(false);
  expect(
    isPayloadless({
      bindings: binding([]),
      events: { press: { ...event, payloadFields: fields } },
    }),
  ).toBe(false);
});

it('dispatches {} only when the component event itself declares no payload fields', () => {
  const press = (payloadFields?: []) =>
    createComponentEventFromHandlerArgs({
      componentMeta: {
        allowedChildren: [],
        bindings: {
          events: { press: { payload: { eventType: 'control.press', fields: [] } } },
        },
        category: 'component',
        directManifestNode: true,
        events: { press: { eventType: 'control.press', label: 'Press', payloadFields } },
        name: 'Control',
        props: {},
      },
      eventName: 'press',
      handlerArgs: [{ itemId: 'a' }],
      node,
    }).payload;

  expect(press()).toStrictEqual({ itemId: 'a' });
  expect(press([])).toStrictEqual({});
});
