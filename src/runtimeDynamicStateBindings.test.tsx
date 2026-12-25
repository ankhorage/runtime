import { expect, it, mock } from 'bun:test';

import React from 'react';
import { act, create } from 'react-test-renderer';

import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';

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
const FilterProbe = ({ value }: { readonly value?: unknown }): React.ReactElement => (
  <output>{JSON.stringify(value)}</output>
);
const registry: ComponentRegistry = { FilterProbe, ListProbe, ValueProbe };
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
  const renderer = mountRepositoryRows(stateAdapter, ['acme']);

  expect(readBranch(renderer)).toEqual(['main']);
  act(() => renderer.update(renderRepositoryRows(stateAdapter, ['runtime'])));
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

it('keeps two repository rows with dotted keys subscribed independently', () => {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: {
      repositoryBranches: {
        'acme.runtime': { branch: 'main' },
        runtime: { branch: 'next' },
      },
    },
  });
  const renderer = mountRepositoryRows(stateAdapter, ['acme.runtime', 'runtime']);

  expect(readBranches(renderer)).toEqual([['main'], ['next']]);
  act(() =>
    expect(stateAdapter.set(['repositoryBranches', 'acme.runtime', 'branch'], 'release')).toEqual({
      ok: true,
    }),
  );
  expect(readBranches(renderer)).toEqual([['release'], ['next']]);
  act(() =>
    expect(stateAdapter.set(['repositoryBranches', 'runtime', 'branch'], 'canary')).toEqual({
      ok: true,
    }),
  );
  expect(readBranches(renderer)).toEqual([['release'], ['canary']]);
});

it('recalculates a dynamic subscription when its context object retains identity', () => {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: {
      repositoryBranches: { acme: { branch: 'main' }, runtime: { branch: 'next' } },
    },
  });
  const bindingContext = { repositories: [{ key: 'acme' }] };
  const renderer = mountRepositoryRowsWithContext(stateAdapter, bindingContext);

  expect(readBranch(renderer)).toEqual(['main']);
  const [repository] = bindingContext.repositories;
  if (repository === undefined) throw new Error('Expected repository context.');
  repository.key = 'runtime';
  act(() => renderer.update(renderRepositoryRowsWithContext(stateAdapter, bindingContext)));
  expect(readBranch(renderer)).toEqual(['next']);
  act(() =>
    expect(stateAdapter.set(['repositoryBranches', 'runtime', 'branch'], 'release')).toEqual({
      ok: true,
    }),
  );
  expect(readBranch(renderer)).toEqual(['release']);
});

it('reactively recalculates filtered values when an enabled rule changes', () => {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { search: { canton: 'ZH' } },
  });
  const renderer = mountFilteredCompanies(stateAdapter);

  expect(readFilteredCompanies(renderer)).toEqual(['[{"canton":"ZH","id":"first"}]']);
  act(() => expect(stateAdapter.set('search.canton', 'BE')).toEqual({ ok: true }));
  expect(readFilteredCompanies(renderer)).toEqual(['[{"canton":"BE","id":"second"}]']);
});

it('subscribes to state paths read inside string compositions', () => {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { greeting: { name: 'Ada' }, prefix: 'Hi' },
  });
  let renderer: ReturnType<typeof create> | undefined;
  act(() => {
    renderer = create(
      <RuntimeRenderer
        dataBindings={{
          greeting: {
            componentId: 'greeting',
            props: {
              value: {
                value: {
                  kind: 'string',
                  parts: [
                    { capability: 'state.prefix' },
                    { kind: 'literal', value: ' ' },
                    { kind: 'state', path: { kind: 'literal', value: 'greeting.name' } },
                  ],
                },
              },
            },
          },
        }}
        node={{ id: 'greeting', type: 'ValueProbe' }}
        registry={registry}
        stateAdapter={stateAdapter}
      />,
    );
  });
  if (renderer === undefined) throw new Error('Expected mounted RuntimeRenderer.');

  expect(renderer.root.findByType('output').children).toEqual(['Hi Ada']);
  act(() => expect(stateAdapter.set('prefix', 'Hello')).toEqual({ ok: true }));
  expect(renderer.root.findByType('output').children).toEqual(['Hello Ada']);
  act(() => expect(stateAdapter.set('greeting.name', 'Grace')).toEqual({ ok: true }));
  expect(renderer.root.findByType('output').children).toEqual(['Hello Grace']);
});

function mountRepositoryRows(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  keys: readonly string[],
): ReturnType<typeof create> {
  let renderer: ReturnType<typeof create> | undefined;
  act(() => {
    renderer = create(renderRepositoryRows(stateAdapter, keys));
  });
  if (renderer === undefined) throw new Error('Expected mounted RuntimeRenderer.');
  return renderer;
}

function renderRepositoryRows(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  keys: readonly string[],
): React.ReactElement {
  return renderRepositoryRowsWithContext(stateAdapter, {
    repositories: keys.map((key) => ({ key })),
  });
}

function mountRepositoryRowsWithContext(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  bindingContext: { readonly repositories: { key: string }[] },
): ReturnType<typeof create> {
  let renderer: ReturnType<typeof create> | undefined;
  act(() => {
    renderer = create(renderRepositoryRowsWithContext(stateAdapter, bindingContext));
  });
  if (renderer === undefined) throw new Error('Expected mounted RuntimeRenderer.');
  return renderer;
}

function renderRepositoryRowsWithContext(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  bindingContext: { readonly repositories: { readonly key: string }[] },
): React.ReactElement {
  return (
    <RuntimeRenderer
      bindingContext={bindingContext}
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

function readBranches(renderer: ReturnType<typeof create>): readonly unknown[][] {
  return renderer.root
    .findAllByType('output')
    .slice(1)
    .map((output) => output.children);
}

function mountFilteredCompanies(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
): ReturnType<typeof create> {
  let renderer: ReturnType<typeof create> | undefined;
  act(() => {
    renderer = create(
      <RuntimeRenderer
        bindingContext={{
          companies: [
            { canton: 'ZH', id: 'first' },
            { canton: 'BE', id: 'second' },
          ],
        }}
        dataBindings={{
          filteredCompanies: {
            componentId: 'filteredCompanies',
            props: {
              value: {
                value: {
                  kind: 'filter',
                  rules: [
                    {
                      path: 'canton',
                      value: { capability: 'state.search', path: 'canton' },
                    },
                  ],
                  source: { capability: 'context.companies' },
                },
              },
            },
          },
        }}
        node={{ id: 'filteredCompanies', type: 'FilterProbe' }}
        registry={registry}
        stateAdapter={stateAdapter}
      />,
    );
  });
  if (renderer === undefined) throw new Error('Expected mounted RuntimeRenderer.');
  return renderer;
}

function readFilteredCompanies(renderer: ReturnType<typeof create>): readonly unknown[] {
  return renderer.root.findByType('output').children;
}
