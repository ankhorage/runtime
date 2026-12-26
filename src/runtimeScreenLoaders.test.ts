import { expect, it } from 'bun:test';

import React from 'react';
import { act, create } from 'react-test-renderer';

import type { ScreenDataLoaderDefinition, ScreenSpec, UiNode } from '@ankhorage/contracts';
import { isRecord } from '@ankhorage/utility/object';

import {
  createRuntimeScreenLoaderRequestKey,
  createRuntimeScreenOperationLoaderRequestLifecycle,
  executeRuntimeScreenOperationLoaders,
  useRuntimeScreenOperationLoaders,
} from './runtimeScreenLoaders';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

it('executes loaders once per dependency key and rejects stale completions', () => {
  const lifecycle = createRuntimeScreenOperationLoaderRequestLifecycle();
  const initialRequestId = lifecycle.start('initial');

  expect(initialRequestId).toBe(1);
  expect(lifecycle.start('initial')).toBeUndefined();
  expect(lifecycle.isCurrent({ dependencyKey: 'initial', requestId: initialRequestId ?? 0 })).toBe(
    true,
  );

  const changedRequestId = lifecycle.start('changed');
  expect(changedRequestId).toBe(2);
  expect(lifecycle.start('changed')).toBeUndefined();
  expect(lifecycle.isCurrent({ dependencyKey: 'initial', requestId: initialRequestId ?? 0 })).toBe(
    false,
  );
  expect(lifecycle.isCurrent({ dependencyKey: 'changed', requestId: changedRequestId ?? 0 })).toBe(
    true,
  );

  lifecycle.invalidate();
  expect(lifecycle.isCurrent({ dependencyKey: 'changed', requestId: changedRequestId ?? 0 })).toBe(
    false,
  );
});

it('provides screen-local result slots without an invalidation source and clears them on selection changes', async () => {
  let state: ReturnType<typeof useRuntimeScreenOperationLoaders> | undefined;
  const actionsScreen = {
    id: 'actions',
    name: 'Actions',
    root: { id: 'root', type: 'View' },
  } satisfies ScreenSpec;
  const selectedScreen = {
    id: 'selected-actions',
    name: 'Selected actions',
    root: { id: 'root', type: 'View' },
  } satisfies ScreenSpec;

  function Probe({ screen }: { readonly screen: ScreenSpec }) {
    state = useRuntimeScreenOperationLoaders({ screen });
    return null;
  }

  let renderer: ReturnType<typeof create> | undefined;
  await act(async () => {
    renderer = create(React.createElement(Probe, { screen: actionsScreen }));
    await Promise.resolve();
  });

  const writeResultSlot = state?.writeResultSlot;
  expect(writeResultSlot).toBeDefined();
  if (writeResultSlot === undefined) throw new Error('Expected a screen-local result writer.');

  await act(async () => {
    writeResultSlot('submission', 'first');
    await Promise.resolve();
  });
  expect(state?.resultSlots.submission).toBe('first');

  await act(async () => {
    renderer?.update(React.createElement(Probe, { screen: selectedScreen }));
    await Promise.resolve();
  });
  expect(state?.resultSlots.submission).toBeUndefined();

  await act(async () => {
    writeResultSlot('submission', 'stale');
    await Promise.resolve();
  });
  expect(state?.resultSlots.submission).toBeUndefined();
  await act(() => renderer?.unmount());
});

it('includes canonical capability and state values resolved for loader input in the dependency key', () => {
  const root = { id: 'loader-root', type: 'View' } satisfies UiNode;
  const screen = { id: 'loader', name: 'Loader', root } satisfies ScreenSpec;
  const loaders = [
    {
      capability: 'api.projects.read',
      input: {
        projectId: { capability: 'navigator.route', path: 'params.projectId' },
        selectedProjectId: { capability: 'state.selectedProjectId' },
      },
      result: 'openProject',
    },
  ] satisfies readonly ScreenDataLoaderDefinition[];
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { selectedProjectId: 'project-a' },
  });

  const projectAKey = createRuntimeScreenLoaderRequestKey({
    capabilityValues: { 'navigator.route': { params: { projectId: 'project-a' } } },
    loaders,
    screenId: screen.id,
    stateAdapter,
  });
  const projectBKey = createRuntimeScreenLoaderRequestKey({
    capabilityValues: { 'navigator.route': { params: { projectId: 'project-b' } } },
    loaders,
    screenId: screen.id,
    stateAdapter,
  });

  expect(projectAKey).not.toBe(projectBKey);
  expect(projectAKey).toContain('project-a');
});

it('enriches loader collection items in order without removing records whose reads fail', async () => {
  const root = { id: 'media-root', type: 'View' } satisfies UiNode;
  const screen = { id: 'media', name: 'Media', root } satisfies ScreenSpec;

  const result = await executeRuntimeScreenOperationLoaders({
    executeCapability: createMediaEnrichmentExecutor(),
    loaders: createMediaEnrichmentLoaders(),
    screen,
  });

  expect(result.resultSlots).toEqual({
    media: {
      items: [
        {
          content: { thumbnailUri: 'https://media.example/1' },
          id: 'media-1',
          metadata: { label: 'First' },
        },
        { id: 'media-2', metadata: { label: 'Second' } },
      ],
      page: { next: 'cursor-2' },
    },
  });
  expect(result.diagnostics).toEqual([
    { code: 'media-unavailable', message: 'Media is unavailable.', severity: 'error' },
  ]);
});

function createMediaEnrichmentExecutor() {
  return ({ capability, input }: { capability: string; input?: unknown }) => {
    if (capability === 'projects.social.media.list') return Promise.resolve(mediaListResult);
    if (isRecord(input) && input.mediaId === 'media-1') return Promise.resolve(mediaContentResult);
    return Promise.resolve(mediaUnavailableResult);
  };
}

function createMediaEnrichmentLoaders(): readonly ScreenDataLoaderDefinition[] {
  return [
    {
      capability: 'projects.social.media.list',
      enrich: {
        item: {
          capability: 'projects.social.media.content',
          input: { mediaId: { capability: 'runtime.repeat.item', path: 'id' } },
          result: 'content',
        },
        path: 'items',
      },
      result: 'media',
    },
  ];
}

const mediaListResult = {
  data: {
    items: [
      { id: 'media-1', metadata: { label: 'First' } },
      { id: 'media-2', metadata: { label: 'Second' } },
    ],
    page: { next: 'cursor-2' },
  },
  ok: true as const,
};

const mediaContentResult = {
  data: { thumbnailUri: 'https://media.example/1' },
  ok: true as const,
};

const mediaUnavailableResult = {
  diagnostics: [
    { code: 'media-unavailable', message: 'Media is unavailable.', severity: 'error' as const },
  ],
  ok: false as const,
};
