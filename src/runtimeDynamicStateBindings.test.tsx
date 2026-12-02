import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';
import { expect, it, mock } from 'bun:test';
import React from 'react';
import { act, create } from 'react-test-renderer';

import type { ComponentRegistry } from './registry';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter';

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

void mock.module('react-native', () => ({
  StyleSheet: { create: <TStyles,>(styles: TStyles): TStyles => styles },
  Text: 'text',
  View: 'view',
}));

const { RuntimeRenderer } = await import('./RuntimeRenderer');

const ValueProbe = ({ value }: { readonly value?: unknown }): React.ReactElement => (
  <output>{String(value)}</output>
);
const ListProbe = ({ children }: { readonly children?: React.ReactNode }): React.ReactElement => (
  <output>{children}</output>
);
const registry: ComponentRegistry = { ListProbe, ValueProbe };
const node = {
  children: [{ id: 'branch', type: 'ValueProbe' }],
  id: 'repositories',
  repeat: {
    itemAlias: 'repository',
    keyPath: 'key',
    source: { capability: 'context.repositories' },
  },
  type: 'ListProbe',
} satisfies UiNode;
const dataBindings = {
  branch: {
    componentId: 'branch',
    props: {
      value: {
        value: {
          kind: 'state',
          path: {
            items: [
              { kind: 'literal', value: 'repositoryBranches' },
              { capability: 'context.repository', path: 'key' },
              { kind: 'literal', value: 'branch' },
            ],
            kind: 'array',
          },
        },
      },
    },
  },
} satisfies ComponentDataBindingRegistry;

it('keeps repeated repository-row reads subscribed to the current item key', () => {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: {
      repositoryBranches: { acme: { branch: 'main' }, runtime: { branch: 'next' } },
    },
  });
  const renderer = mountRepositoryRows(stateAdapter, 'acme');

  expect(readBranch(renderer)).toEqual(['main']);
  act(() => renderer.update(renderRepositoryRows(stateAdapter, 'runtime')));
  expect(readBranch(renderer)).toEqual(['next']);
  act(() =>
    expect(stateAdapter.set('repositoryBranches.acme.branch', 'ignored')).toEqual({ ok: true }),
  );
  expect(readBranch(renderer)).toEqual(['next']);
  act(() =>
    expect(stateAdapter.set('repositoryBranches.runtime.branch', 'release')).toEqual({ ok: true }),
  );
  expect(readBranch(renderer)).toEqual(['release']);
});

function mountRepositoryRows(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  key: string,
): ReturnType<typeof create> {
  let renderer: ReturnType<typeof create> | undefined;
  act(() => {
    renderer = create(renderRepositoryRows(stateAdapter, key));
  });
  if (renderer === undefined) throw new Error('Expected mounted RuntimeRenderer.');
  return renderer;
}

function renderRepositoryRows(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  key: string,
): React.ReactElement {
  return (
    <RuntimeRenderer
      bindingContext={{ repositories: [{ key }] }}
      dataBindings={dataBindings}
      node={node}
      registry={registry}
      stateAdapter={stateAdapter}
    />
  );
}

function readBranch(renderer: ReturnType<typeof create>): readonly unknown[] {
  return renderer.root.findAllByType('output')[1]?.children ?? [];
}
