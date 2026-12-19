import { expect, it } from 'bun:test';

import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';

import {
  resolveRuntimeBindings,
  resolveRuntimeBindingsAsync,
  type RuntimeBindingResultLifecycle,
} from './runtimeBindings';

const node: UiNode = { id: 'root', type: 'View' };

const dataBindings = {
  root: {
    componentId: 'root',
    props: {
      empty: {
        empty: { state: 'empty', value: { kind: 'literal', value: 'Empty' } },
        error: { state: 'error', value: { kind: 'literal', value: 'Wrong error' } },
        loading: { state: 'loading', value: { kind: 'literal', value: 'Wrong loading' } },
        value: { capability: 'api.projects.read', path: 'missing', result: 'empty' },
      },
      error: {
        empty: { state: 'empty', value: { kind: 'literal', value: 'Wrong empty' } },
        error: { state: 'error', value: { kind: 'literal', value: 'Error' } },
        loading: { state: 'loading', value: { kind: 'literal', value: 'Wrong loading' } },
        value: { capability: 'api.projects.read', result: 'error' },
      },
      loading: {
        empty: { state: 'empty', value: { kind: 'literal', value: 'Wrong empty' } },
        error: { state: 'error', value: { kind: 'literal', value: 'Wrong error' } },
        loading: { state: 'loading', value: { kind: 'literal', value: 'Loading' } },
        value: { capability: 'api.projects.read', result: 'loading' },
      },
      preserved: {
        empty: { state: 'empty', value: { kind: 'literal', value: 'Empty' } },
        error: { state: 'error', value: { kind: 'literal', value: 'Error' } },
        loading: { state: 'loading', value: { kind: 'literal', value: 'Loading' } },
        value: { capability: 'context.missing' },
      },
      reactive: {
        empty: { state: 'empty', value: { kind: 'literal', value: 'Empty' } },
        error: { state: 'error', value: { kind: 'literal', value: 'Error' } },
        loading: { state: 'loading', value: { kind: 'literal', value: 'Loading' } },
        value: { capability: 'api.projects.read', result: 'reactive' },
      },
      successful: {
        empty: { state: 'empty', value: { kind: 'literal', value: 'Empty' } },
        error: { state: 'error', value: { kind: 'literal', value: 'Error' } },
        loading: { state: 'loading', value: { kind: 'literal', value: 'Loading' } },
        value: { capability: 'api.projects.read', result: 'successful' },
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
  successful: 'authored successful',
};

const initial = {
  dataBindings,
  node,
  props,
  resultLifecycle: {
    error: 'error',
    loading: 'loading',
    reactive: 'loading',
  } satisfies RuntimeBindingResultLifecycle,
  resultSlots: { empty: {} },
};
const expectedInitial = {
  empty: 'Empty',
  error: 'Error',
  loading: 'Loading',
  preserved: 'authored fallback',
  reactive: 'Loading',
  successful: 'authored successful',
};

it('resolves the declared lifecycle expression and preserves authored props without a result lifecycle', async () => {
  expect(resolveRuntimeBindings(initial).props).toEqual(expectedInitial);
  expect((await resolveRuntimeBindingsAsync(initial)).props).toEqual(expectedInitial);

  const updated = {
    ...initial,
    resultLifecycle: {},
    resultSlots: { reactive: false, successful: false },
  };
  expect(resolveRuntimeBindings(updated).props).toMatchObject({
    reactive: false,
    successful: false,
  });
  expect((await resolveRuntimeBindingsAsync(updated)).props).toMatchObject({
    reactive: false,
    successful: false,
  });
});
