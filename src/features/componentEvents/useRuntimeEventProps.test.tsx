import { expect, it, mock } from 'bun:test';

import React from 'react';
import { act, create } from 'react-test-renderer';

import type {
  ComponentDataBindingRegistry,
  SerializableValue,
  UiComponentMetaRegistry,
  UiNode,
} from '@ankhorage/contracts';

import type { RuntimeCapabilityExecutionArgs } from '../../runtimeBindings.js';
import { createRuntimeMemoryStateAdapter } from '../../runtimeStateAdapter.js';

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

void mock.module('react-native', () => ({
  StyleSheet: { create: <TStyles,>(styles: TStyles): TStyles => styles },
  Text: 'text',
  View: 'view',
}));

const { RuntimeRenderer } = await import('../../RuntimeRenderer.js');
const { RuntimeRendererConfigProvider } = await import('../../RuntimeRendererConfig.js');

type Callback = (value?: unknown) => unknown;

interface CallbackProps {
  readonly onValueChange?: Callback;
}

const node: UiNode = { id: 'control', type: 'Control' };

const bindings: ComponentDataBindingRegistry = {
  control: {
    componentId: 'control',
    events: {
      valueChange: [
        {
          target: {
            capability: 'host.record',
            input: {
              owner: { capability: 'context.owner' },
              value: { capability: 'control.valueChange', path: 'payload.value' },
            },
          },
        },
      ],
    },
  },
};

const buttonMeta: UiComponentMetaRegistry = {
  Button: {
    allowedChildren: [],
    category: 'component',
    directManifestNode: true,
    events: { press: { eventType: 'button.press', label: 'Press', payloadFields: [] } },
    name: 'Button',
    props: {},
  },
};

it('keeps callbacks stable while using the current context, handler and executor', async () => {
  const harness = createHarness();
  const renderer = await mountAsync(harness.render('first'));
  const stable = harness.latest();

  await settleAsync(() => renderer.update(harness.render('second')));
  expect(harness.latest()).toBe(stable);
  await settleAsync(() => expect(stable?.('a')).toBe('second'));

  expect(harness.inputs).toEqual([['second', { owner: 'second', value: 'a' }]]);
  expect(harness.calls).toEqual(['second:a']);
  act(() => renderer.unmount());
});

it('stops dispatching while unbound or disabled and resumes after reattachment', async () => {
  const harness = createHarness();
  const renderer = await mountAsync(harness.render('first'));
  const stable = harness.latest();

  for (const options of [{ dataBindings: {} }, { disabled: true }]) {
    await settleAsync(() => renderer.update(harness.render('second', options)));
    expect(harness.latest()).not.toBe(stable);
    await settleAsync(() => stable?.('b'));
  }
  expect(harness.inputs).toEqual([]);

  await settleAsync(() => renderer.update(harness.render('third')));
  expect(harness.latest()).toBe(stable);
  await settleAsync(() => stable?.('c'));

  expect(harness.inputs).toEqual([['third', { owner: 'third', value: 'c' }]]);
  expect(harness.calls).toEqual(['second:b', 'second:b', 'third:c']);
  act(() => renderer.unmount());
});

it('does not share callbacks between component or node identities', async () => {
  const received: (Callback | undefined)[] = [];
  const Control = ({ onValueChange }: CallbackProps) => {
    received.push(onValueChange);
    return null;
  };
  const Replacement = (props: CallbackProps) => <Control {...props} />;
  const render = (id: string, Component: React.ComponentType<CallbackProps>) => (
    <RuntimeRenderer
      dataBindings={{ [id]: { componentId: id, events: { valueChange: [] } } }}
      node={{ id, type: 'Control' }}
      registry={{ Control: Component }}
    />
  );
  const renderer = await mountAsync(render('control', Control));
  const first = received.at(-1);
  await settleAsync(() => renderer.update(render('control', Replacement)));
  const second = received.at(-1);
  await settleAsync(() => renderer.update(render('other', Replacement)));

  expect(second).not.toBe(first);
  expect(received.at(-1)).not.toBe(second);
  act(() => renderer.unmount());
});

it('dispatches once from an effect and replaces the whole selection without cleared fields', async () => {
  const selections = [
    { color: '#000000', harmony: 'triadic', tone: null },
    { color: '#111111', harmony: undefined, tone: null },
  ] as const;
  const harness = createPickerHarness(selections);
  const renderer = await mountAsync(harness.render(0));
  expect(harness.stateAdapter.get('selection')).toEqual({ data: selections[0], ok: true });

  await settleAsync(() => renderer.update(harness.render(1)));

  expect(harness.changes).toEqual([...selections]);
  expect(Object.hasOwn(selections[1], 'harmony')).toBe(true);
  expect(harness.stateAdapter.get('selection')).toStrictEqual({
    data: { color: '#111111', tone: null },
    ok: true,
  });
  act(() => renderer.unmount());
});

it('dispatches an empty payload for a press declared payloadless by component metadata', async () => {
  const pressEvent = { nativeEvent: {}, preventDefault: () => undefined };
  const harness = createButtonHarness(pressEvent);
  const renderer = await mountAsync(harness.tree);

  await settleAsync(() => {
    (renderer.root.findByType('button').props as { onClick: () => void }).onClick();
  });

  expect(harness.originals).toEqual([pressEvent]);
  expect(harness.inputs).toEqual([
    { event: { payload: {}, sourceNodeId: 'press', type: 'button.press' } },
  ]);
  act(() => renderer.unmount());
});

/*** Renders one bound control whose original callback and context carry the given owner. */
function createHarness() {
  const received: (Callback | undefined)[] = [];
  const calls: string[] = [];
  const inputs: unknown[] = [];
  const Control = ({ onValueChange }: CallbackProps) => {
    received.push(onValueChange);
    return null;
  };

  return {
    calls,
    inputs,
    latest: () => received.at(-1),
    render(
      owner: string,
      options: { dataBindings?: ComponentDataBindingRegistry; disabled?: boolean } = {},
    ) {
      const original: Callback = (value) => {
        calls.push(`${owner}:${String(value)}`);
        return owner;
      };
      return (
        <RuntimeRendererConfigProvider
          value={{ resolveNodeProps: () => ({ onValueChange: original }) }}
        >
          <RuntimeRenderer
            bindingContext={{ owner }}
            dataBindings={options.dataBindings ?? bindings}
            disableActions={options.disabled}
            executeCapability={({ input }: RuntimeCapabilityExecutionArgs) => {
              inputs.push([owner, input]);
              return Promise.resolve({ data: null, ok: true });
            }}
            node={node}
            registry={{ Control }}
            resolveEventCapability={() => 'control.valueChange'}
          />
        </RuntimeRendererConfigProvider>
      );
    },
  };
}

/*** Renders a picker that reports its selection from an effect depending on the callback. */
function createPickerHarness(selections: readonly object[]) {
  const changes: object[] = [];
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const Picker = ({ index, onValueChange }: CallbackProps & { readonly index: number }) => {
    React.useEffect(() => {
      // Bounded so that a regression fails the assertion instead of looping forever.
      const selection = selections.at(index);
      if (selection === undefined || changes.length >= 10) return;
      changes.push(selection);
      onValueChange?.(selection);
    }, [index, onValueChange]);
    return null;
  };
  const dataBindings: ComponentDataBindingRegistry = {
    control: {
      componentId: 'control',
      events: {
        valueChange: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: { kind: 'literal', value: 'selection' },
                value: { capability: 'control.valueChange', path: 'payload.value' },
              },
            },
          },
        ],
      },
    },
  };

  return {
    changes,
    stateAdapter,
    render: (index: number) => (
      <RuntimeRenderer
        isRoot
        dataBindings={dataBindings}
        executeCapability={({ input }) => {
          stateAdapter.set('selection', (input as { value: SerializableValue }).value);
          return Promise.resolve({ data: null, ok: true });
        }}
        node={{ ...node, props: { index } }}
        registry={{ Control: Picker }}
        resolveEventCapability={() => 'control.valueChange'}
        stateAdapter={stateAdapter}
      />
    ),
  };
}

/*** Renders a nested button that passes a native press event, described as payloadless. */
function createButtonHarness(pressEvent: object) {
  const originals: unknown[] = [];
  const inputs: unknown[] = [];
  const Button = ({ onPress }: { readonly onPress?: Callback }) => (
    <button onClick={() => onPress?.(pressEvent)} />
  );
  const Root = ({ children }: { readonly children?: React.ReactNode }) => <>{children}</>;
  const onPress = (value: unknown) => originals.push(value);
  const tree = (
    <RuntimeRendererConfigProvider
      value={{
        componentMeta: buttonMeta,
        resolveNodeProps: ({ node: current, props }) =>
          current.type === 'Button' ? { ...props, onPress } : props,
      }}
    >
      <RuntimeRenderer
        dataBindings={{
          press: {
            componentId: 'press',
            events: {
              press: [
                {
                  target: {
                    capability: 'host.record',
                    input: { event: { capability: 'button.press' } },
                  },
                },
              ],
            },
          },
        }}
        executeCapability={({ input }) => {
          inputs.push(input);
          return Promise.resolve({ data: null, ok: true });
        }}
        node={{ children: [{ id: 'press', type: 'Button' }], id: 'root', type: 'Root' }}
        registry={{ Button, Root }}
        resolveEventCapability={() => 'button.press'}
      />
    </RuntimeRendererConfigProvider>
  );

  return { inputs, originals, tree };
}

/*** Runs an interaction and lets its effects and asynchronous event dispatch settle. */
async function settleAsync(action: () => unknown): Promise<void> {
  await act(() => {
    action();
    return Promise.resolve();
  });
}

/*** Mounts a tree and lets its initial effects settle. */
async function mountAsync(tree: React.ReactElement): Promise<ReturnType<typeof create>> {
  let renderer: ReturnType<typeof create> | undefined;
  await settleAsync(() => {
    renderer = create(tree);
  });
  if (renderer === undefined) throw new Error('Expected mounted RuntimeRenderer.');
  return renderer;
}
