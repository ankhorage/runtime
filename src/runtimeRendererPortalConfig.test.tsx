import { expect, it, mock } from 'bun:test';

import React from 'react';
import { act, create } from 'react-test-renderer';

import type { ComponentDataBindingRegistry, StateAdapter, UiNode } from '@ankhorage/contracts';

import type { ComponentRegistry } from './registry.js';
import {
  RuntimeRendererConfigProvider,
  useRuntimeRendererConfig,
} from './RuntimeRendererConfig.js';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter.js';

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

void mock.module('react-native', () => ({
  StyleSheet: { create: <TStyles,>(styles: TStyles): TStyles => styles },
  Text: 'text',
  View: 'view',
}));

const { RuntimeRenderer } = await import('./RuntimeRenderer.js');

let capturedPortalChildren: React.ReactElement | undefined;
let expectedStateAdapter: StateAdapter | undefined;
let expectedExecutor: unknown;

const Portal = ({ children }: { readonly children?: React.ReactNode }): React.ReactElement => {
  capturedPortalChildren = <>{children}</>;
  return <output data-kind="portal" />;
};

const Rows = ({ children }: { readonly children?: React.ReactNode }): React.ReactElement => (
  <section>{children}</section>
);

const RowLabel = ({ value }: { readonly value?: unknown }): React.ReactElement => (
  <output data-row={String(value)} />
);

const ConfigProbe = (): React.ReactElement => {
  const config = useRuntimeRendererConfig();
  const context = config.bindingContext;

  return (
    <output
      data-executor={String(config.executeCapability === expectedExecutor)}
      data-inherited={String(context?.inherited)}
      data-local={String(context?.local)}
      data-row-alias={String((context?.row as undefined | { label?: unknown })?.label)}
      data-state-adapter={String(config.stateAdapter === expectedStateAdapter)}
    />
  );
};

const Action = ({ onPress }: { readonly onPress?: () => void }): React.ReactElement => (
  <button onClick={onPress}>Select</button>
);

const registry: ComponentRegistry = { Action, ConfigProbe, Portal, RowLabel, Rows };

const node = {
  children: [
    {
      children: [
        { id: 'row-label', type: 'RowLabel' },
        { id: 'config-probe', type: 'ConfigProbe' },
        { id: 'action', type: 'Action' },
      ],
      id: 'rows',
      repeat: { itemAlias: 'row', source: { capability: 'context.rows' } },
      type: 'Rows',
    },
  ],
  id: 'portal',
  type: 'Portal',
} satisfies UiNode;

const dataBindings = {
  action: {
    componentId: 'action',
    events: { press: [{ target: { capability: 'api.rows.select' } }] },
  },
  'row-label': {
    componentId: 'row-label',
    props: { value: { value: { capability: 'context.row', path: 'label' } } },
  },
} satisfies ComponentDataBindingRegistry;

it('preserves effective Runtime configuration for repeated children rendered outside provider ancestry', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const executeCapability = mock(() => Promise.resolve({ data: null, ok: true as const }));
  expectedStateAdapter = stateAdapter;
  expectedExecutor = executeCapability;
  const mountedSourceRenderer = mountSourceRenderer({
    executeCapability,
    rows: [{ label: 'First repository' }],
    stateAdapter,
  });
  const mountedPortalRenderer = mountCapturedPortalChildren();

  expectPortalConfiguration(mountedPortalRenderer, 'First repository');

  await act(async () => {
    const buttonProps = mountedPortalRenderer.root.findByType('button').props as {
      readonly onClick?: unknown;
    };
    const { onClick } = buttonProps;
    if (!isVoidCallback(onClick)) throw new Error('Expected the action button to have onClick.');
    onClick();
    await Promise.resolve();
  });
  expect(executeCapability).toHaveBeenCalledTimes(1);

  updateSourceRenderer(mountedSourceRenderer, {
    executeCapability,
    rows: [{ label: 'Updated repository' }],
    stateAdapter,
  });
  const updatedPortalChildren = getCapturedPortalChildren();
  act(() => {
    mountedPortalRenderer.update(updatedPortalChildren);
  });

  expectPortalConfiguration(mountedPortalRenderer, 'Updated repository');
});

function mountSourceRenderer(args: {
  readonly executeCapability: ReturnType<typeof mock>;
  readonly rows: readonly { readonly label: string }[];
  readonly stateAdapter: StateAdapter;
}): ReturnType<typeof create> {
  let renderer: ReturnType<typeof create> | undefined;
  act(() => {
    renderer = create(renderSource(args));
  });
  if (renderer === undefined) throw new Error('Expected the source renderer to mount.');
  return renderer;
}

function updateSourceRenderer(
  renderer: ReturnType<typeof create>,
  args: {
    readonly executeCapability: ReturnType<typeof mock>;
    readonly rows: readonly { readonly label: string }[];
    readonly stateAdapter: StateAdapter;
  },
): void {
  act(() => {
    renderer.update(renderSource(args));
  });
}

function renderSource(args: {
  readonly executeCapability: ReturnType<typeof mock>;
  readonly rows: readonly { readonly label: string }[];
  readonly stateAdapter: StateAdapter;
}): React.ReactElement {
  return (
    <RuntimeRendererConfigProvider
      value={{
        bindingContext: { inherited: 'outer' },
        dataBindings,
        executeCapability: args.executeCapability,
        stateAdapter: args.stateAdapter,
      }}
    >
      <RuntimeRenderer
        isRoot
        bindingContext={{ local: 'root', rows: args.rows }}
        node={node}
        registry={registry}
      />
    </RuntimeRendererConfigProvider>
  );
}

function mountCapturedPortalChildren(): ReturnType<typeof create> {
  let renderer: ReturnType<typeof create> | undefined;
  act(() => {
    renderer = create(getCapturedPortalChildren());
  });
  if (renderer === undefined) throw new Error('Expected detached portal children to render.');
  return renderer;
}

function getCapturedPortalChildren(): React.ReactElement {
  if (capturedPortalChildren === undefined)
    throw new Error('Expected the portal to capture children.');
  return capturedPortalChildren;
}

function isVoidCallback(value: unknown): value is () => void {
  return typeof value === 'function';
}

function expectPortalConfiguration(renderer: ReturnType<typeof create>, row: string): void {
  expect(renderer.root.findByProps({ 'data-row': row })).toBeDefined();
  expect(renderer.root.findByProps({ 'data-inherited': 'outer' })).toBeDefined();
  expect(renderer.root.findByProps({ 'data-local': 'root' })).toBeDefined();
  expect(renderer.root.findByProps({ 'data-row-alias': row })).toBeDefined();
  expect(renderer.root.findByProps({ 'data-state-adapter': 'true' })).toBeDefined();
  expect(renderer.root.findByProps({ 'data-executor': 'true' })).toBeDefined();
}
