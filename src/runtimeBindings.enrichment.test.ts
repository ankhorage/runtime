import { expect, it } from 'bun:test';

import type { BindingValue } from '@ankhorage/contracts';
import { isRecord } from '@ankhorage/utility/object';

import type { RuntimeCapabilityExecutor } from './runtimeBindings';
import { executeRuntimeBindingInvocation } from './runtimeBindings';

const node = { id: 'root', type: 'View' } as const;

it('adds collection reads at a nested target without replacing source metadata', async () => {
  const result = await executeRuntimeBindingInvocation(
    {
      capability: 'calendar.events',
      enrich: {
        item: {
          capability: 'media.read',
          input: { id: { capability: 'runtime.repeat.item', path: 'id' } },
          result: 'metadata.media',
        },
        path: 'items',
        targetPath: 'metadata.media',
      },
    },
    { executeCapability: createCalendarExecutor() },
    { node },
  );

  expect(result).toEqual({
    data: {
      items: [
        {
          id: 'event-1',
          metadata: {
            approval: 'approved',
            media: { id: 'event-1', uri: 'https://media.example/event-1' },
            title: 'First',
          },
        },
        { id: 'event-2', metadata: 'authoritative' },
      ],
      page: { next: 'cursor-2' },
    },
    ok: true,
  });
});

it('keeps legacy dotted item result names literal when no nested target is declared', async () => {
  const result = await executeRuntimeBindingInvocation(
    {
      capability: 'calendar.events',
      enrich: {
        item: { capability: 'media.read', result: 'metadata.media' },
        path: 'items',
      },
    },
    { executeCapability: createCalendarExecutor() },
    { node },
  );

  expect(result).toEqual({
    data: {
      items: [
        {
          id: 'event-1',
          metadata: { approval: 'approved', title: 'First' },
          'metadata.media': { id: null, uri: 'https://media.example/event-1' },
        },
        {
          id: 'event-2',
          metadata: 'authoritative',
          'metadata.media': { id: null, uri: 'https://media.example/event-1' },
        },
      ],
      page: { next: 'cursor-2' },
    },
    ok: true,
  });
});

function createCalendarExecutor(): RuntimeCapabilityExecutor {
  return ({ capability, input }) => {
    if (capability === 'calendar.events') {
      const data: BindingValue = {
        items: [
          { id: 'event-1', metadata: { approval: 'approved', title: 'First' } },
          { id: 'event-2', metadata: 'authoritative' },
        ],
        page: { next: 'cursor-2' },
      };
      return Promise.resolve({
        data,
        ok: true,
      });
    }
    const id = isRecord(input) && typeof input.id === 'string' ? input.id : null;
    const data: BindingValue = { id, uri: 'https://media.example/event-1' };
    return Promise.resolve({ data, ok: true });
  };
}
