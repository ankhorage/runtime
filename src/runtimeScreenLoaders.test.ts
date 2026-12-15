import { expect, it } from 'bun:test';

import type { ScreenDataLoaderDefinition, ScreenSpec, UiNode } from '@ankhorage/contracts';

import {
  createRuntimeScreenLoaderRequestKey,
  createRuntimeScreenOperationLoaderRequestLifecycle,
} from './runtimeScreenLoaders';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter';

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
