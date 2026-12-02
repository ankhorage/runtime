import { expect, it } from 'bun:test';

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
