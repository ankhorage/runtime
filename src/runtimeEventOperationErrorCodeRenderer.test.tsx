import { describe, expect, test } from 'bun:test';

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import type { AppManifest } from '@ankhorage/contracts';

import { createComponentRegistry } from './registry.js';
import { RuntimeRendererConfigProvider } from './RuntimeRendererConfig.js';

const { RuntimeScreen } = await import('./RuntimeScreen');

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const manifest = {
  dataBindings: {
    editor: {
      componentId: 'editor',
      events: { press: [{ target: { capability: 'api.posts.publish' } }] },
      props: {
        label: { value: { capability: 'runtime.eventOperation', path: 'errorCode' } },
      },
    },
  },
  infra: {
    apis: {
      posts: {
        endpoints: {
          posts: {
            id: 'posts',
            operations: {
              publish: {
                id: 'publish',
                validationError: { codePath: 'error.code', codes: ['past_local_time'] },
              },
            },
          },
        },
        id: 'posts',
      },
    },
  },
} as unknown as AppManifest;

const screen = { id: 'screen', name: 'Screen', root: { id: 'editor', type: 'Editor' } };

interface EditorProps {
  readonly label?: string;
  readonly onPress?: () => void;
}

const Editor = (_props: EditorProps) => null;
const registry = createComponentRegistry({ Editor });

describe('runtime.eventOperation error code of rendered screens', () => {
  test('binds the code declared by the screen manifest', async () => {
    const executeCapability = () =>
      Promise.resolve({
        ok: false as const,
        diagnostics: [{ code: 'past_local_time', message: 'private', severity: 'error' as const }],
      });
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      renderer = TestRenderer.create(
        <RuntimeRendererConfigProvider
          value={{ executeCapability, onDiagnostics: () => undefined }}
        >
          <RuntimeScreen manifest={manifest} registry={registry} screen={screen} />
        </RuntimeRendererConfigProvider>,
      );
      await Promise.resolve();
    });
    const editor = () => renderer?.root.findByType(Editor).props as EditorProps;

    await act(async () => {
      editor().onPress?.();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(editor().label).toBe('past_local_time');
    act(() => renderer?.unmount());
  });
});
