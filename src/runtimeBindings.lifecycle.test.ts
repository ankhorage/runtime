import { expect, it } from 'bun:test';

import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';

import { resolveRuntimeBindings, resolveRuntimeBindingsAsync } from './runtimeBindings';

const node: UiNode = { id: 'root', type: 'View' };

const dataBindings = {
  root: {
    componentId: 'root',
    props: {
      empty: {
        empty: { state: 'empty', value: { kind: 'literal', value: 'Empty' } },
        loading: { state: 'loading' },
        value: { capability: 'context.missing' },
      },
      error: {
        empty: { state: 'empty' },
        error: { state: 'error', value: { kind: 'literal', value: 'Error' } },
        loading: { state: 'loading' },
        value: { capability: 'context.missing' },
      },
      loading: {
        loading: { state: 'loading', value: { kind: 'literal', value: 'Loading' } },
        value: { capability: 'context.missing' },
      },
      preserved: {
        empty: { state: 'empty' },
        error: { state: 'error' },
        loading: { state: 'loading' },
        value: { capability: 'context.missing' },
      },
      reactive: {
        loading: { state: 'loading', value: { kind: 'literal', value: 'Loading' } },
        value: { capability: 'context.value' },
      },
    },
  },
} satisfies ComponentDataBindingRegistry;

const props = {
  empty: 'authored empty',
  error: 'authored error',
  loading: 'authored loading',
  preserved: 'authored fallback',
  reactive: 'authored reactive',
};

const initial = { capabilityValues: {}, dataBindings, node, props };
const expectedInitial = {
  empty: 'Empty',
  error: 'Error',
  loading: 'Loading',
  preserved: 'authored fallback',
  reactive: 'Loading',
};

it('preserves authored props and resolves lifecycle values consistently while bindings update', async () => {
  expect(resolveRuntimeBindings(initial).props).toEqual(expectedInitial);
  expect((await resolveRuntimeBindingsAsync(initial)).props).toEqual(expectedInitial);

  const updated = { ...initial, capabilityValues: { 'context.value': false } };
  expect(resolveRuntimeBindings(updated).props.reactive).toBe(false);
  expect((await resolveRuntimeBindingsAsync(updated)).props.reactive).toBe(false);
});
