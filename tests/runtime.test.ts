import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { CAPABILITIES } from '../src/capabilities/index';

const PACKAGE_METADATA = JSON.parse(
  readFileSync(join(import.meta.dir, '..', 'package.json'), 'utf8'),
) as { readonly ankh: { readonly capabilities: unknown } };

describe('runtime contracts', () => {
  it('publishes canonical runtime capabilities', () => {
    expect(CAPABILITIES.map((capability) => capability.id)).toEqual([
      'runtime.render',
      'runtime.actions',
      'runtime.bindings',
      'state.set',
      'state.update',
      'state.delete',
      'runtime.eventOperation',
      'runtime.search',
      'runtime.search.query',
      'runtime.repeat.index',
      'runtime.repeat.item',
    ]);
    expect(CAPABILITIES.map((capability) => capability.owner)).toEqual([
      '@ankhorage/runtime',
      '@ankhorage/runtime',
      '@ankhorage/runtime',
      '@ankhorage/runtime',
      '@ankhorage/runtime',
      '@ankhorage/runtime',
      '@ankhorage/runtime',
      '@ankhorage/runtime',
      '@ankhorage/runtime',
      '@ankhorage/runtime',
      '@ankhorage/runtime',
    ]);
    expect(CAPABILITIES.map((capability) => capability.binding)).toEqual([
      { kind: 'action', bindableAs: ['target'] },
      { kind: 'action', bindableAs: ['target'] },
      { kind: 'state', bindableAs: ['source', 'target'] },
      { kind: 'state', bindableAs: ['target'] },
      { kind: 'state', bindableAs: ['target'] },
      { kind: 'state', bindableAs: ['target'] },
      { kind: 'context', bindableAs: ['source'] },
      { kind: 'state', bindableAs: ['source', 'target'] },
      { kind: 'context', bindableAs: ['source'] },
      { kind: 'context', bindableAs: ['source'] },
      { kind: 'context', bindableAs: ['source'] },
    ]);
    expect(PACKAGE_METADATA.ankh.capabilities).toEqual(CAPABILITIES);
  });
});
