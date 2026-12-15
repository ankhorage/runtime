import { expect, it } from 'bun:test';

import type { BindingExpression } from '@ankhorage/contracts';

import {
  executeRuntimeBindingInvocation,
  resolveRuntimeBindingExpression,
  resolveRuntimeBindingExpressionSync,
} from './runtimeBindings';
import { composeRuntimeCapabilityExecutor } from './runtimeCapabilityExecutor';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter';

it('keeps state reads, sets, and deletes independent for repeated repository rows', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: {
      repositoryBranches: { acme: { branch: 'main' }, runtime: { branch: 'next' } },
    },
  });
  const executeCapability = composeRuntimeCapabilityExecutor({ stateAdapter });
  const path = ['repositoryBranches', 'acme', 'branch'];

  expect(stateAdapter.get(path)).toEqual({ data: 'main', ok: true });
  expect(
    await executeCapability({ capability: 'state.set', input: { path, value: 'release' } }),
  ).toEqual({ data: { path, value: 'release' }, ok: true });
  expect(stateAdapter.get('repositoryBranches.runtime.branch')).toEqual({ data: 'next', ok: true });
  expect(await executeCapability({ capability: 'state.delete', input: { path } })).toEqual({
    data: { path },
    ok: true,
  });
  expect(stateAdapter.get(path)).toEqual({ data: undefined, ok: true });
  expect(stateAdapter.get('repositoryBranches.runtime.branch')).toEqual({ data: 'next', ok: true });
});

it('does not delete a parent state entry for an unresolved fallback path segment', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { repositoryBranches: { acme: { branch: 'main' } } },
  });
  const path = {
    fallback: {
      items: [
        { kind: 'literal', value: 'repositoryBranches' },
        { capability: 'context.repository', path: 'key' },
      ],
      kind: 'array',
    },
    kind: 'fallback',
    value: { capability: 'context.repository', path: 'path' },
  } satisfies BindingExpression;
  const context = { context: { repository: {} }, stateAdapter };
  const executeCapability = composeRuntimeCapabilityExecutor({ stateAdapter });

  expect(resolveRuntimeBindingExpressionSync({ kind: 'state', path }, context)).toBeUndefined();
  expect(await resolveRuntimeBindingExpression({ kind: 'state', path }, context)).toBeUndefined();
  expect(
    await executeRuntimeBindingInvocation(
      {
        capability: 'state.set',
        input: { path, value: { kind: 'literal', value: 'release' } },
      },
      { ...context, executeCapability },
    ),
  ).toMatchObject({ ok: false });
  expect(
    await executeRuntimeBindingInvocation(
      { capability: 'state.delete', input: { path } },
      { ...context, executeCapability },
    ),
  ).toMatchObject({ ok: false });
  expect(stateAdapter.get('repositoryBranches')).toEqual({
    data: { acme: { branch: 'main' } },
    ok: true,
  });
});
