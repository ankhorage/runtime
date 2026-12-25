import { describe, expect, test } from 'bun:test';

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import type { AppManifest } from '@ankhorage/contracts';

import { ManifestProvider } from './ManifestContext.js';
import { createComponentRegistry } from './registry.js';
import type { RuntimeCapabilityExecutionResult } from './runtimeBindings.js';
import { RuntimeRendererConfigProvider } from './RuntimeRendererConfig.js';
import { RuntimeScreen } from './RuntimeScreen.js';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const manifest = {
  dataBindings: {
    editor: {
      componentId: 'editor',
      events: {
        press: [
          {
            target: {
              capability: 'api.drafts.update',
              schedule: {
                kind: 'debounce',
                delayMs: 1,
                sequence: { kind: 'literal', value: 'draft' },
              },
            },
          },
        ],
      },
      props: {
        label: { value: { capability: 'runtime.eventOperation', path: 'status' } },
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

describe('write sequence ownership of rendered applications', () => {
  test('runs one write per application and binds its saving and success state', async () => {
    const settles: (() => void)[] = [];
    const executeCapability = () =>
      new Promise<RuntimeCapabilityExecutionResult>((resolve) => {
        settles.push(() => resolve({ ok: true, data: {} }));
      });
    const application = (
      <ManifestProvider manifest={manifest}>
        <RuntimeRendererConfigProvider value={{ executeCapability }}>
          <RuntimeScreen manifest={manifest} registry={registry} screen={screen} />
        </RuntimeRendererConfigProvider>
      </ManifestProvider>
    );
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(() => {
      renderer = TestRenderer.create(
        <>
          {application}
          {application}
        </>,
      );
    });
    const editors = () => renderer?.root.findAllByType(Editor) ?? [];
    const labels = () => editors().map((node) => (node.props as EditorProps).label);

    await act(async () => {
      for (const node of editors()) (node.props as EditorProps).onPress?.();
      await sleep(20);
    });

    expect(settles).toHaveLength(2);
    expect(labels()).toEqual(['loading', 'loading']);

    await act(async () => {
      settles[0]?.();
      await sleep(5);
    });

    expect(labels()).toEqual(['success', 'loading']);

    await act(async () => {
      settles[1]?.();
      await sleep(5);
    });
    await act(() => renderer?.unmount());
  });
});

/*** Lets debounce delays and queued dispatches progress. */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
