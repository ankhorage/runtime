import { expect, it } from 'bun:test';

import type { ComponentDataBindingRegistry } from '@ankhorage/contracts';
import { isRecord } from '@ankhorage/utility/object';

import { dispatchRuntimeComponentEvent } from './runtimeActionRegistry';

it('enriches event refresh collections once before replacing their declared result slot', async () => {
  const writes: unknown[][] = [];
  const calls: unknown[][] = [];
  const diagnostics = await dispatchMediaRefresh({ calls, writes });

  expect(diagnostics).toEqual([
    { code: 'media-unavailable', message: 'Media is unavailable.', severity: 'error' },
  ]);
  expect(calls).toEqual([
    ['projects.social.media.list', undefined],
    ['projects.social.media.content', { mediaId: 'media-1' }],
    ['projects.social.media.content', { mediaId: 'media-2' }],
  ]);
  expect(writes).toEqual([
    ['media', undefined],
    ['media', enrichedMedia],
  ]);
});

it('does not replace the event result slot when collection enrichment is cancelled', async () => {
  const controller = new AbortController();
  const calls: string[] = [];
  const writes: unknown[][] = [];

  const diagnostics = await dispatchRuntimeComponentEvent({
    dataBindings: mediaRefreshBindings,
    event: { payload: {}, sourceNodeId: 'refresh', type: 'press' },
    eventName: 'press',
    executeCapability: ({ capability }) => {
      calls.push(capability);
      if (capability === 'projects.social.media.list') return Promise.resolve(mediaListResult);
      controller.abort();
      return Promise.resolve(mediaContentResult);
    },
    node: { id: 'refresh', type: 'Button' },
    signal: controller.signal,
    writeResultSlot: (slot, value) => writes.push([slot, value]),
  });

  expect(diagnostics).toEqual([]);
  expect(calls).toEqual(['projects.social.media.list', 'projects.social.media.content']);
  expect(writes).toEqual([['media', undefined]]);
});

function dispatchMediaRefresh(args: { readonly calls: unknown[][]; readonly writes: unknown[][] }) {
  return dispatchRuntimeComponentEvent({
    dataBindings: mediaRefreshBindings,
    event: { payload: {}, sourceNodeId: 'refresh', type: 'press' },
    eventName: 'press',
    executeCapability: ({ capability, input }) => {
      args.calls.push([capability, input]);
      if (capability === 'projects.social.media.list') return Promise.resolve(mediaListResult);
      if (isRecord(input) && input.mediaId === 'media-1')
        return Promise.resolve(mediaContentResult);
      return Promise.resolve(mediaUnavailableResult);
    },
    node: { id: 'refresh', type: 'Button' },
    resultSlots: { media: { items: [{ id: 'stale' }] } },
    writeResultSlot: (slot, value) => args.writes.push([slot, value]),
  });
}

const mediaRefreshBindings = {
  refresh: {
    componentId: 'refresh',
    events: {
      press: [
        {
          target: {
            capability: 'projects.social.media.list',
            enrich: {
              item: {
                capability: 'projects.social.media.content',
                input: { mediaId: { capability: 'runtime.repeat.item', path: 'id' } },
                result: 'content',
              },
              path: 'items',
            },
            result: 'media',
          },
        },
      ],
    },
  },
} as unknown as ComponentDataBindingRegistry;

const enrichedMedia = {
  items: [
    {
      content: { thumbnailUri: 'https://media.example/1' },
      id: 'media-1',
      metadata: { label: 'First' },
    },
    { id: 'media-2', metadata: { label: 'Second' } },
  ],
  page: { next: 'cursor-2' },
};

const mediaListResult = {
  data: {
    items: [
      { id: 'media-1', metadata: { label: 'First' } },
      { id: 'media-2', metadata: { label: 'Second' } },
    ],
    page: { next: 'cursor-2' },
  },
  ok: true as const,
};

const mediaContentResult = {
  data: { thumbnailUri: 'https://media.example/1' },
  ok: true as const,
};

const mediaUnavailableResult = {
  diagnostics: [
    { code: 'media-unavailable', message: 'Media is unavailable.', severity: 'error' as const },
  ],
  ok: false as const,
};
