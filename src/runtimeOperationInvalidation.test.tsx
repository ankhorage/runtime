import { expect, it, mock } from 'bun:test';

import React from 'react';
import { act, create } from 'react-test-renderer';

import type {
  AppManifest,
  ComponentDataBindingRegistry,
  ScreenSpec,
  UiNode,
} from '@ankhorage/contracts';

import type { ComponentRegistry } from './registry';
import type { RuntimeCapabilityExecutionResult } from './runtimeBindings';
import { RuntimeRendererConfigProvider } from './RuntimeRendererConfig';
import type {
  RuntimeOperationInvalidation,
  RuntimeOperationInvalidationSource,
} from './types/operationInvalidation';

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

void mock.module('react-native', () => ({
  StyleSheet: { create: <TStyles,>(styles: TStyles): TStyles => styles },
  Text: 'text',
  View: 'view',
}));

const { RuntimeScreen } = await import('./RuntimeScreen');

interface Observed {
  mounts: number;
  value?: unknown;
  press?: () => void;
}

it('re-reads affected loaders in place and ignores unrelated invalidations', async () => {
  const harness = await renderScreenAsync();
  await harness.resolveAsync('first');

  await harness.invalidateAsync('projects.unrelated');
  expect(harness.pending).toHaveLength(0);

  await harness.invalidateAsync('projects.read');
  expect(harness.observed.value).toBe('first');
  await harness.resolveAsync('second');

  expect(harness.observed.value).toBe('second');
  expect(harness.observed.mounts).toBe(1);
  await harness.unmountAsync();
  expect(harness.listenerCount()).toBe(0);
});

it('discards a read that an invalidation made stale', async () => {
  const harness = await renderScreenAsync();

  await harness.invalidateAsync('projects.read');
  const [stale, fresh] = harness.pending.splice(0);
  await act(async () => {
    fresh?.({ data: 'fresh', ok: true });
    stale?.({ data: 'stale', ok: true });
    await Promise.resolve();
  });

  expect(harness.observed.value).toBe('fresh');
  await harness.unmountAsync();
});

it('replaces an event-written slot with the next authoritative read', async () => {
  const harness = await renderScreenAsync();
  await harness.resolveAsync('loaded');

  await act(async () => {
    harness.observed.press?.();
    await Promise.resolve();
  });
  await harness.resolveAsync('written');
  expect(harness.observed.value).toBe('written');

  await harness.invalidateAsync('projects.read');
  await harness.resolveAsync('authoritative');
  expect(harness.observed.value).toBe('authoritative');
  await harness.unmountAsync();
});

it('renders action results without an invalidation subscription and clears them before a failed action', async () => {
  const harness = await renderScreenWithoutInvalidationAsync();
  await harness.resolveAsync('loaded');

  await harness.pressAsync();
  await harness.resolveAsync('written');
  expect(harness.observed.value).toBe('written');

  await harness.pressAsync();
  await harness.rejectAsync();
  expect(harness.observed.value).toBeUndefined();
  await harness.unmountAsync();
});

function createInvalidationSource() {
  const listeners = new Set<(invalidation: RuntimeOperationInvalidation) => void>();
  const source: RuntimeOperationInvalidationSource = {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return { listeners, source };
}

function createProbe(observed: Observed) {
  return (props: { readonly value?: unknown; readonly onPress?: () => void }) => {
    observed.value = props.value;
    observed.press = props.onPress;
    React.useEffect(() => {
      observed.mounts += 1;
    }, []);
    return null;
  };
}

async function renderScreenAsync() {
  const observed: Observed = { mounts: 0 };
  const pending: ((result: RuntimeCapabilityExecutionResult) => void)[] = [];
  const { listeners, source } = createInvalidationSource();
  const registry: ComponentRegistry = { Probe: createProbe(observed) };
  const config = {
    dataBindings,
    executeCapability: () =>
      new Promise<RuntimeCapabilityExecutionResult>((resolve) => pending.push(resolve)),
    operationInvalidationSource: source,
  };
  let renderer: ReturnType<typeof create> | undefined;
  await act(async () => {
    renderer = create(
      <RuntimeRendererConfigProvider value={config}>
        <RuntimeScreen manifest={manifest} registry={registry} screen={screen} />
      </RuntimeRendererConfigProvider>,
    );
    await Promise.resolve();
  });
  const mounted = renderer;
  if (mounted === undefined) throw new Error('Expected mounted RuntimeScreen.');

  return {
    observed,
    pending,
    listenerCount: () => listeners.size,
    async invalidateAsync(capability: string) {
      await act(async () => {
        for (const listener of listeners) listener({ capabilities: [capability] });
        await Promise.resolve();
      });
    },
    async resolveAsync(data: string) {
      await act(async () => {
        pending.shift()?.({ data, ok: true });
        await Promise.resolve();
      });
    },
    async unmountAsync() {
      await act(async () => {
        mounted.unmount();
        await Promise.resolve();
      });
    },
  };
}

async function renderScreenWithoutInvalidationAsync() {
  const observed: Observed = { mounts: 0 };
  const pending: ((result: RuntimeCapabilityExecutionResult) => void)[] = [];
  const registry: ComponentRegistry = { Probe: createProbe(observed) };
  const config = {
    dataBindings,
    executeCapability: () =>
      new Promise<RuntimeCapabilityExecutionResult>((resolve) => pending.push(resolve)),
  };
  let renderer: ReturnType<typeof create> | undefined;
  await act(async () => {
    renderer = create(
      <RuntimeRendererConfigProvider value={config}>
        <RuntimeScreen manifest={manifest} registry={registry} screen={screen} />
      </RuntimeRendererConfigProvider>,
    );
    await Promise.resolve();
  });
  const mounted = renderer;
  if (mounted === undefined) throw new Error('Expected mounted RuntimeScreen.');

  return {
    observed,
    async pressAsync() {
      await act(async () => {
        observed.press?.();
        await Promise.resolve();
      });
    },
    async rejectAsync() {
      await act(async () => {
        pending.shift()?.({ diagnostics: [], ok: false });
        await Promise.resolve();
      });
    },
    async resolveAsync(data: string) {
      await act(async () => {
        pending.shift()?.({ data, ok: true });
        await Promise.resolve();
      });
    },
    async unmountAsync() {
      await act(async () => {
        mounted.unmount();
        await Promise.resolve();
      });
    },
  };
}

const root = { id: 'probe', type: 'Probe' } satisfies UiNode;

const dataBindings = {
  probe: {
    componentId: 'probe',
    events: {
      press: [{ target: { capability: 'projects.read', result: 'project' } }],
    },
    props: { value: { value: { capability: 'result.project', result: 'project' } } },
  },
} satisfies ComponentDataBindingRegistry;

const screen = {
  dataLoaders: [{ capability: 'projects.read', result: 'project' }],
  id: 'project',
  name: 'Project',
  root,
} satisfies ScreenSpec;

const manifest = {
  activeThemeId: 'default',
  infra: { plugins: [] },
  metadata: { name: 'Invalidation', version: '1.0.0' },
  settings: {},
  themes: [],
} as unknown as AppManifest;
