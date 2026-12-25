import { expect, it, mock } from 'bun:test';

import React from 'react';
import { act, create } from 'react-test-renderer';

import type {
  ComponentDataBindingRegistry,
  UiComponentMetaRegistry,
  UiNode,
} from '@ankhorage/contracts';

import type { ComponentRegistry } from './registry.js';

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

void mock.module('react-native', () => ({
  StyleSheet: { create: <TStyles,>(styles: TStyles): TStyles => styles },
  Text: 'text',
  View: 'view',
}));

const { RuntimeRenderer } = await import('./RuntimeRenderer.js');

const Bar = ({
  actions,
  branding,
  children,
}: {
  readonly actions?: React.ReactNode;
  readonly branding?: React.ReactNode;
  readonly children?: React.ReactNode;
}): React.ReactElement => (
  <header>
    <section data-slot="branding">{branding}</section>
    <section data-slot="actions">{actions}</section>
    <section data-slot="children">{children}</section>
  </header>
);

const Label = ({ text }: { readonly text?: unknown }): React.ReactElement => (
  <span>{String(text)}</span>
);

const OptionsProbe = ({ options }: { readonly options?: unknown }): React.ReactElement => (
  <output data-options={JSON.stringify(options)} />
);

const registry: ComponentRegistry = { Bar, Label, OptionsProbe };

const componentMeta = {
  Bar: {
    allowedChildren: ['Label'],
    category: 'component',
    directManifestNode: true,
    name: 'Bar',
    props: {},
    slots: { actions: { label: 'Actions' }, branding: { label: 'Branding' } },
  },
} satisfies UiComponentMetaRegistry;

const node = {
  children: [{ id: 'default', props: { text: 'default' }, type: 'Label' }],
  id: 'bar',
  slots: {
    actions: [
      { id: 'action-1', props: { text: 'one' }, type: 'Label' },
      { id: 'action-2', props: { text: 'two' }, type: 'Label' },
    ],
    branding: [{ id: 'brand', props: { text: 'brand' }, type: 'Label' }],
    undeclared: [{ id: 'hidden', props: { text: 'hidden' }, type: 'Label' }],
  },
  type: 'Bar',
} satisfies UiNode;

const optionsDataBindings = {
  'select-slot': {
    componentId: 'select-slot',
    props: {
      options: {
        value: {
          fallback: { kind: 'literal', value: [] },
          kind: 'fallback',
          value: {
            fields: { label: 'name', value: 'id' },
            kind: 'project',
            source: { capability: 'api.workspaces.list', path: 'items', result: 'workspaces' },
          },
        },
      },
    },
  },
} satisfies ComponentDataBindingRegistry;

const sectionText = (renderer: ReturnType<typeof create>, slot: string): string =>
  JSON.stringify(
    renderer.root
      .findByProps({ 'data-slot': slot })
      .findAllByType('span')
      .map((span) => span.children),
  );

it('renders declared named slots through the renderer into the matching component props', () => {
  let renderer!: ReturnType<typeof create>;
  act(() => {
    renderer = create(
      <RuntimeRenderer componentMeta={componentMeta} node={node} registry={registry} />,
    );
  });

  expect(sectionText(renderer, 'actions')).toBe('[["one"],["two"]]');
  expect(sectionText(renderer, 'branding')).toBe('[["brand"]]');
  expect(sectionText(renderer, 'children')).toBe('[["default"]]');
  expect(JSON.stringify(renderer.toJSON())).not.toContain('hidden');
});

it('renders no named slots without published component metadata', () => {
  let renderer!: ReturnType<typeof create>;
  act(() => {
    renderer = create(<RuntimeRenderer node={node} registry={registry} />);
  });

  expect(sectionText(renderer, 'actions')).toBe('[]');
});

it('keeps reactive bindings, result slots and fallbacks working inside slot nodes', () => {
  const slotNode = {
    id: 'bar',
    slots: { actions: [{ id: 'select-slot', type: 'OptionsProbe' }] },
    type: 'Bar',
  } satisfies UiNode;
  const options = (renderer: ReturnType<typeof create>): unknown =>
    renderer.root.findByType('output').props['data-options'];
  let renderer!: ReturnType<typeof create>;

  act(() => {
    renderer = create(
      <RuntimeRenderer
        componentMeta={componentMeta}
        dataBindings={optionsDataBindings}
        node={slotNode}
        registry={registry}
      />,
    );
  });
  expect(options(renderer)).toBe('[]');

  act(() => {
    renderer.update(
      <RuntimeRenderer
        componentMeta={componentMeta}
        dataBindings={optionsDataBindings}
        node={slotNode}
        registry={registry}
        resultSlots={{ workspaces: { items: [{ id: 'a', name: 'Alpha' }] } }}
      />,
    );
  });
  expect(options(renderer)).toBe('[{"label":"Alpha","value":"a"}]');
});
