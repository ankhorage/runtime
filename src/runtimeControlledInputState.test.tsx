import { describe, expect, it, mock } from 'bun:test';

import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import type {
  ComponentDataBindingRegistry,
  UiComponentMetaRegistry,
  UiNode,
} from '@ankhorage/contracts';

import type { ComponentRegistry } from './registry.js';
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
const { composeRuntimeCapabilityExecutor } = await import('./runtimeCapabilityExecutor.js');

const Bar = ({ search }: { readonly search?: React.ReactNode }): React.ReactElement => (
  <header>{search}</header>
);

const Input = (props: {
  readonly value?: string;
  readonly onClear?: () => void;
  readonly onValueChange?: (value: string) => void;
}): React.ReactElement => <input {...props} />;

const registry: ComponentRegistry = { Bar, Input };

const componentMeta = {
  Bar: {
    allowedChildren: ['Input'],
    category: 'component',
    directManifestNode: true,
    name: 'Bar',
    props: {},
    slots: { search: { label: 'Search' } },
  },
} satisfies UiComponentMetaRegistry;

const node = {
  id: 'bar',
  slots: { search: [{ id: 'search', type: 'Input' }] },
  type: 'Bar',
} satisfies UiNode;

const path = { kind: 'literal', value: 'search.draft' } as const;

const dataBindings = {
  search: {
    componentId: 'search',
    events: {
      clear: [{ target: { capability: 'state.delete', input: { path } } }],
      valueChange: [
        {
          target: {
            capability: 'state.set',
            input: { path, value: { capability: 'input.valueChange', path: 'payload.value' } },
          },
        },
      ],
    },
    props: {
      value: {
        value: {
          fallback: { kind: 'literal', value: '' },
          kind: 'fallback',
          value: { kind: 'state', path },
        },
      },
    },
  },
} satisfies ComponentDataBindingRegistry;

function mountSearch() {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(
      <RuntimeRenderer
        componentMeta={componentMeta}
        dataBindings={dataBindings}
        executeCapability={composeRuntimeCapabilityExecutor({ stateAdapter })}
        node={node}
        registry={registry}
        resolveEventCapability={({ eventName }) => `input.${eventName}`}
        stateAdapter={stateAdapter}
      />,
    );
  });
  if (renderer === undefined) throw new Error('Expected mounted RuntimeRenderer.');
  const mounted = renderer;
  return {
    input: () => mounted.root.findByType('input').props as React.ComponentProps<typeof Input>,
    stored: () => {
      const result = stateAdapter.get('search.draft');
      return result.ok ? result.data : undefined;
    },
  };
}

describe('controlled input state feedback', () => {
  it('stores and renders each edit of a named-slot input before its change callback returns', async () => {
    const search = mountSearch();

    for (const value of ['a', 'ac', 'a', 'Acme AG', 'Ac AG']) {
      await act(async () => {
        search.input().onValueChange?.(value);
        expect(search.stored()).toBe(value);
        await Promise.resolve();
      });
      expect(search.input().value).toBe(value);
    }
  });

  it('applies the clear action before its callback returns', async () => {
    const search = mountSearch();

    await act(async () => {
      search.input().onValueChange?.('Acme');
      await Promise.resolve();
    });
    await act(async () => {
      search.input().onClear?.();
      expect(search.stored()).toBeUndefined();
      await Promise.resolve();
    });

    expect(search.input().value).toBe('');
  });
});
