import { expect, it, mock } from 'bun:test';

import React from 'react';
import { act, create } from 'react-test-renderer';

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
const FilterProbe = ({ value }: { readonly value?: unknown }): React.ReactElement => (
  <output>{JSON.stringify(value)}</output>
);

it('subscribes to indexed array sources, indices, and edited fields', () => {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: {
      destinations: [
        { id: 'first', text: 'One' },
        { id: 'second', text: 'Two' },
      ],
      editText: 'Updated',
      selectedIndex: 1,
    },
  });
  let renderer: ReturnType<typeof create> | undefined;
  act(() => {
    renderer = create(
      <RuntimeRenderer
        dataBindings={{
          destinations: {
            componentId: 'destinations',
            props: {
              value: {
                value: {
                  kind: 'arrayItem',
                  operation: 'edit',
                  source: { capability: 'state.destinations' },
                  index: { capability: 'state.selectedIndex' },
                  fields: { text: { capability: 'state.editText' } },
                },
              },
            },
          },
        }}
        node={{ id: 'destinations', type: 'FilterProbe' }}
        registry={{ FilterProbe }}
        stateAdapter={stateAdapter}
      />,
    );
  });
  const mounted = renderer;
  if (mounted === undefined) throw new Error('Expected mounted RuntimeRenderer.');
  const read = () => mounted.root.findByType('output').children;
  expect(read()).toEqual(['[{"id":"first","text":"One"},{"id":"second","text":"Updated"}]']);
  act(() => expect(stateAdapter.set('selectedIndex', 0)).toEqual({ ok: true }));
  expect(read()).toEqual(['[{"id":"first","text":"Updated"},{"id":"second","text":"Two"}]']);
  act(() => expect(stateAdapter.set('editText', 'Changed')).toEqual({ ok: true }));
  expect(read()).toEqual(['[{"id":"first","text":"Changed"},{"id":"second","text":"Two"}]']);
  act(() =>
    expect(stateAdapter.set('destinations', [{ id: 'only', text: 'Base' }])).toEqual({ ok: true }),
  );
  expect(read()).toEqual(['[{"id":"only","text":"Changed"}]']);
});
