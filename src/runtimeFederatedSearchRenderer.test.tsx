import { describe, expect, test } from 'bun:test';

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import type { AppManifest } from '@ankhorage/contracts';

import { createComponentRegistry } from './registry.js';
import type { RuntimeCapabilityExecutionArgs } from './runtimeBindings.js';
import { RuntimeRendererConfigProvider } from './RuntimeRendererConfig.js';
import { RuntimeScreen } from './RuntimeScreen.js';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const provider = {
  capability: 'api.companies.search',
  fields: { name: 'name' },
  id: 'companies',
  pagination: { input: 'offset', kind: 'offset' },
};

const manifest = {
  dataBindings: {
    input: {
      componentId: 'input',
      events: {
        submitEditing: [
          {
            target: {
              identity: { field: 'name' },
              query: { kind: 'literal', value: 'acme' },
              result: 'companies',
              rules: [{ id: 'name', providers: [provider] }],
              schedule: { delayMs: 1, kind: 'debounce' },
            },
          },
        ],
      },
    },
    list: {
      componentId: 'list',
      events: { endReached: [{ target: { continueSearch: 'companies' } }] },
      props: {
        items: { value: { capability: 'runtime.search', path: 'items', result: 'companies' } },
      },
    },
  },
} as unknown as AppManifest;

const screen = {
  id: 'screen',
  name: 'Screen',
  root: {
    id: 'root',
    type: 'Stack',
    children: [
      { id: 'input', type: 'Input' },
      { id: 'list', type: 'List' },
    ],
  },
};

interface SearchProps {
  readonly items?: readonly { readonly value: { readonly name: string } }[];
  readonly onEndReached?: () => void;
  readonly onSubmitEditing?: () => void;
}

const Stack = ({ children }: { readonly children?: React.ReactNode }) => <>{children}</>;
const Input = (_props: SearchProps) => null;
const List = (_props: SearchProps) => null;
const registry = createComponentRegistry({ Input, List, Stack });

describe('federated search of a rendered screen', () => {
  test('shares one search between the input and the result list', async () => {
    const inputs: unknown[] = [];
    const executeCapability = ({ input }: RuntimeCapabilityExecutionArgs) => {
      inputs.push(input);
      return Promise.resolve({ data: [{ name: `Company ${inputs.length}` }], ok: true as const });
    };
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(() => {
      renderer = TestRenderer.create(
        <RuntimeRendererConfigProvider value={{ executeCapability }}>
          <RuntimeScreen manifest={manifest} registry={registry} screen={screen} />
        </RuntimeRendererConfigProvider>,
      );
    });
    const props = (component: React.ComponentType<SearchProps>) =>
      renderer?.root.findByType(component).props as SearchProps;

    await act(async () => {
      props(Input).onSubmitEditing?.();
      await sleep(20);
    });
    await act(async () => {
      props(List).onEndReached?.();
      await sleep(20);
    });

    expect(inputs).toEqual([{ offset: 0 }, { offset: 1 }]);
    expect(props(List).items?.map(({ value }) => value.name)).toEqual(['Company 1', 'Company 2']);
    await act(() => renderer?.unmount());
  });
});

/*** Lets debounce delays and queued dispatches progress. */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
