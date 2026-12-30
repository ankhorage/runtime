import type { Capability } from '@ankhorage/contracts/capability';

export const CAPABILITIES = [
  {
    id: 'runtime.render',
    owner: '@ankhorage/runtime',
    access: ['invoke'],
    binding: {
      kind: 'action',
      bindableAs: ['target'],
    },
    label: 'Render runtime',
  },
  {
    id: 'runtime.actions',
    owner: '@ankhorage/runtime',
    access: ['invoke'],
    binding: {
      kind: 'action',
      bindableAs: ['target'],
    },
    label: 'Execute runtime actions',
  },
  {
    id: 'runtime.bindings',
    owner: '@ankhorage/runtime',
    access: ['read', 'write'],
    binding: {
      kind: 'state',
      bindableAs: ['source', 'target'],
    },
    label: 'Runtime bindings',
  },
  {
    id: 'state.set',
    owner: '@ankhorage/runtime',
    access: ['invoke', 'write'],
    binding: {
      kind: 'state',
      bindableAs: ['target'],
    },
    label: 'Set runtime state',
    input: {
      schema: {
        type: 'object',
        required: ['path', 'value'],
        properties: {
          path: {
            anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
          },
          value: {},
        },
      },
    },
    output: {
      schema: {
        type: 'object',
        required: ['path', 'value'],
        properties: {
          path: {
            anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
          },
          value: {},
        },
      },
    },
  },
  {
    id: 'state.update',
    owner: '@ankhorage/runtime',
    access: ['invoke', 'write'],
    binding: {
      kind: 'state',
      bindableAs: ['target'],
    },
    label: 'Update runtime state',
    input: {
      schema: {
        type: 'object',
        required: ['path', 'update'],
        properties: {
          path: {
            anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
          },
          update: {
            type: 'object',
            required: ['kind', 'value'],
            properties: {
              kind: { type: 'string', enum: ['append'] },
              value: {},
            },
          },
        },
      },
    },
    output: {
      schema: {
        type: 'object',
        required: ['path', 'value'],
        properties: {
          path: {
            anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
          },
          value: { type: 'array' },
        },
      },
    },
  },
  {
    id: 'state.delete',
    owner: '@ankhorage/runtime',
    access: ['invoke', 'write'],
    binding: {
      kind: 'state',
      bindableAs: ['target'],
    },
    label: 'Delete runtime state',
    input: {
      schema: {
        type: 'object',
        required: ['path'],
        properties: {
          path: {
            anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
          },
        },
      },
    },
    output: {
      schema: {
        type: 'object',
        required: ['path'],
        properties: {
          path: {
            anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
          },
        },
      },
    },
  },
  {
    id: 'runtime.eventOperation',
    owner: '@ankhorage/runtime',
    access: ['read', 'subscribe'],
    binding: {
      kind: 'context',
      bindableAs: ['source'],
    },
    label: 'Runtime event operation',
    output: {
      schema: {
        type: 'object',
        required: ['status', 'loading', 'errorMessage'],
        properties: {
          status: { type: 'string', enum: ['idle', 'loading', 'success', 'error'] },
          loading: { type: 'boolean' },
          errorMessage: { type: 'string' },
          errorCode: { type: 'string' },
          failureDetail: {
            type: 'object',
            additionalProperties: {
              anyOf: [
                { type: 'integer' },
                { type: 'array', items: { type: 'integer' } },
                { type: 'string' },
              ],
            },
          },
          nodeId: { type: 'string' },
          capability: { type: 'string' },
        },
      },
    },
  },
  {
    id: 'runtime.search',
    owner: '@ankhorage/runtime',
    access: ['invoke', 'read'],
    binding: {
      kind: 'state',
      bindableAs: ['source', 'target'],
    },
    label: 'Runtime federated search',
    output: {
      schema: {
        type: 'object',
        required: ['hasMore', 'items', 'providers', 'query', 'status'],
        properties: {
          hasMore: { type: 'boolean' },
          items: { type: 'array', items: { type: 'object' } },
          providers: { type: 'array', items: { type: 'object' } },
          query: { type: 'string' },
          status: {
            type: 'string',
            enum: ['idle', 'loading', 'success', 'empty', 'partial', 'error'],
          },
          queryId: { type: 'string' },
          ruleId: { type: 'string' },
        },
      },
    },
  },
  {
    id: 'runtime.search.query',
    owner: '@ankhorage/runtime',
    access: ['read'],
    binding: {
      kind: 'context',
      bindableAs: ['source'],
    },
    label: 'Runtime search query',
    output: { schema: { type: 'string' } },
  },
  {
    id: 'runtime.repeat.index',
    owner: '@ankhorage/runtime',
    access: ['read'],
    binding: {
      kind: 'context',
      bindableAs: ['source'],
    },
    label: 'Runtime repeat index',
    output: { schema: { type: 'integer' } },
  },
  {
    id: 'runtime.repeat.item',
    owner: '@ankhorage/runtime',
    access: ['read'],
    binding: {
      kind: 'context',
      bindableAs: ['source'],
    },
    label: 'Runtime repeat item',
  },
] as const satisfies readonly Capability[];
