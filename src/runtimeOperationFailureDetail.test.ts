import { expect, it } from 'bun:test';

import type {
  ApiDefinitionRegistry,
  ComponentDataBindingRegistry,
  DataOperationConfig,
} from '@ankhorage/contracts';

import { projectRuntimeOperationFailureDetail } from './features/apiCapabilities/projectRuntimeOperationFailureDetail.js';
import { dispatchRuntimeComponentEvent } from './runtimeActionRegistry.js';
import type { RuntimeCapabilityExecutionResult } from './runtimeBindings.js';
import {
  createRuntimeEventOperationBindingContext,
  createRuntimeEventOperationLifecycle,
  type RuntimeEventOperationState,
} from './runtimeEventOperationLifecycle.js';

const OPERATION = {
  failureDetail: {
    cases: [
      {
        code: 'import_rejected',
        details: [
          { name: 'rejectedRows', path: 'error.rejected_rows', type: 'integer-array' },
          { name: 'reason', path: 'error.reason', type: 'code', codes: ['invalid_value'] },
          { name: 'totalRows', path: 'error.total_rows', type: 'integer' },
        ],
        status: 400,
      },
    ],
    codePath: 'error.code',
  },
  id: 'imports.submit',
  intent: 'action',
  protocol: 'http',
} satisfies DataOperationConfig;

const OUTCOME_OPERATION = {
  ...OPERATION,
  failureDetail: {
    codePath: 'error.code',
    cases: [
      {
        status: 409,
        code: 'import_incomplete',
        details: [
          {
            type: 'outcome-array',
            name: 'outcomes',
            path: 'data.outcomes',
            maxItems: 3,
            statuses: ['created', 'conflict'],
            codes: ['identity_conflict'],
          },
        ],
      },
    ],
  },
} satisfies DataOperationConfig;

it('projects only bounded, allow-listed outcome values after exact failure matching', () => {
  const body = {
    error: { code: 'import_incomplete' },
    data: {
      outcomes: [
        { identity: 'secret', message: 'private', rowIndex: 0, status: 'created' },
        { code: 'identity_conflict', internalId: 42, rowIndex: 2, status: 'conflict' },
      ],
    },
  };
  const detail = projectRuntimeOperationFailureDetail({
    body,
    operation: OUTCOME_OPERATION,
    status: 409,
  });
  expect(detail).toEqual({
    outcomes: [
      { rowIndex: 0, status: 'created' },
      { code: 'identity_conflict', rowIndex: 2, status: 'conflict' },
    ],
  });
  expect(JSON.stringify(detail)).not.toContain('secret');
  expect(
    projectRuntimeOperationFailureDetail({ body, operation: OUTCOME_OPERATION, status: 422 }),
  ).toBeUndefined();
});

it.each([
  [
    { rowIndex: 0, status: 'created' },
    { rowIndex: 0, status: 'conflict' },
  ],
  [{ rowIndex: -1, status: 'created' }],
  [{ rowIndex: 1.5, status: 'created' }],
  [{ rowIndex: 0, status: 'unknown' }],
  [{ rowIndex: 0, status: 'conflict', code: 'server_only' }],
  [
    { rowIndex: 0, status: 'created' },
    { rowIndex: 1, status: 'created' },
    { rowIndex: 2, status: 'created' },
    { rowIndex: 3, status: 'created' },
  ],
])('withholds a malformed outcome array %j', (...outcomes) => {
  expect(
    projectRuntimeOperationFailureDetail({
      body: { error: { code: 'import_incomplete' }, data: { outcomes } },
      operation: OUTCOME_OPERATION,
      status: 409,
    }),
  ).toBeUndefined();
});

it('projects only declared fields for the exact declared status and code pair', () => {
  const body = {
    error: {
      code: 'import_rejected',
      message: 'server-only explanation',
      reason: 'invalid_value',
      rejected_rows: [2, 7],
      total_rows: 9,
    },
    token: 'server-only-token',
  };

  const result = projectRuntimeOperationFailureDetail({
    body,
    operation: OPERATION,
    status: 400,
  });

  expect(result).toEqual({
    reason: 'invalid_value',
    rejectedRows: [2, 7],
    totalRows: 9,
  });
  expect(JSON.stringify(result)).not.toContain('server-only');
});

it.each([
  ['a different status', 409, { error: { code: 'import_rejected', rejected_rows: [2] } }],
  ['an undeclared code', 400, { error: { code: 'other', rejected_rows: [2] } }],
  ['a malformed code', 400, { error: { code: ['import_rejected'], rejected_rows: [2] } }],
  [
    'a body with no valid declared fields',
    400,
    { error: { code: 'import_rejected', rejected_rows: [2.5] } },
  ],
])('withholds all details for %s', (_name, status, body) => {
  expect(
    projectRuntimeOperationFailureDetail({ body, operation: OPERATION, status }),
  ).toBeUndefined();
});

it('drops undeclared or incorrectly typed individual fields', () => {
  const result = projectRuntimeOperationFailureDetail({
    body: {
      error: {
        code: 'import_rejected',
        message: 'must not escape',
        reason: 'server_detail',
        rejected_rows: [1, '2'],
        total_rows: 3.5,
      },
    },
    operation: OPERATION,
    status: 400,
  });

  expect(result).toBeUndefined();
});

it('exposes a failure detail only in the failing event-operation context and clears it on retry', async () => {
  const { lifecycle, results, states, writes } = createFailureDetailTestContext();

  await dispatchFailureDetail({ lifecycle, results, writes });
  expectFailureDetailState(states, writes);

  await dispatchFailureDetail({ lifecycle, results, writes });
  expect(states.slice(-2)).toEqual([
    {
      capability: 'api.imports.submit',
      errorMessage: '',
      loading: true,
      nodeId: 'import',
      status: 'loading',
    },
    {
      capability: 'api.imports.submit',
      errorMessage: 'The operation could not be completed. Please try again.',
      loading: false,
      nodeId: 'import',
      status: 'error',
    },
  ]);
  expect(writes).toEqual([
    ['importResult', undefined],
    ['importResult', undefined],
  ]);
});

it('carries sanitized outcomes through the existing event-operation failure context', async () => {
  const states: RuntimeEventOperationState[] = [];
  const lifecycle = createRuntimeEventOperationLifecycle((state) => states.push(state));
  const failureDetail = projectRuntimeOperationFailureDetail({
    body: {
      error: { code: 'import_incomplete' },
      data: { outcomes: [{ identity: 'secret', rowIndex: 0, status: 'created' }] },
    },
    operation: OUTCOME_OPERATION,
    status: 409,
  });
  const results: RuntimeCapabilityExecutionResult[] = [
    { ok: false, diagnostics: [], failureDetail },
  ];
  await dispatchFailureDetail({ lifecycle, results, writes: [] });
  const failure = states.at(-1);
  if (failure === undefined) throw new Error('Expected a failed event operation.');
  expect(createRuntimeEventOperationBindingContext({}, failure)).toMatchObject({
    runtime: {
      eventOperation: { failureDetail: { outcomes: [{ rowIndex: 0, status: 'created' }] } },
    },
  });
});

function expectFailureDetailState(
  states: readonly RuntimeEventOperationState[],
  writes: readonly (readonly [string, unknown])[],
): void {
  const failure = states.at(-1);
  if (failure === undefined) throw new Error('Expected a failed event operation.');
  expect(failure).toMatchObject({
    failureDetail: { reason: 'invalid_value', rejectedRows: [2, 7], totalRows: 9 },
    status: 'error',
  });
  expect(createRuntimeEventOperationBindingContext({}, failure)).toMatchObject({
    runtime: { eventOperation: { failureDetail: { rejectedRows: [2, 7] } } },
  });
  expect(writes).toEqual([['importResult', undefined]]);
}

function createFailureDetailTestContext() {
  const states: RuntimeEventOperationState[] = [];
  return {
    lifecycle: createRuntimeEventOperationLifecycle((state) => states.push(state)),
    results: [
      {
        diagnostics: [{ code: 'import_rejected', message: 'server-only error', severity: 'error' }],
        failureDetail: { reason: 'invalid_value', rejectedRows: [2, 7], totalRows: 9 },
        ok: false,
      },
      {
        diagnostics: [
          { code: 'adapter-error', message: 'server-only retry error', severity: 'error' },
        ],
        ok: false,
      },
    ] satisfies RuntimeCapabilityExecutionResult[],
    states,
    writes: [] as (readonly [string, unknown])[],
  };
}

function dispatchFailureDetail(args: {
  readonly lifecycle: ReturnType<typeof createRuntimeEventOperationLifecycle>;
  readonly results: RuntimeCapabilityExecutionResult[];
  readonly writes: (readonly [string, unknown])[];
}): Promise<readonly unknown[]> {
  return dispatchRuntimeComponentEvent({
    apis: APIS,
    dataBindings: BINDINGS,
    event: { payload: {}, sourceNodeId: 'import', type: 'button.press' },
    eventName: 'press',
    eventOperationLifecycle: args.lifecycle,
    executeCapability: () => resolveFailureDetailResult(args.results),
    node: { id: 'import', type: 'Button' },
    resultSlots: { importResult: { old: 'success-result' } },
    writeResultSlot: (slot, value) => args.writes.push([slot, value]),
  });
}

function resolveFailureDetailResult(
  results: RuntimeCapabilityExecutionResult[],
): Promise<RuntimeCapabilityExecutionResult> {
  const result = results.shift();
  if (result === undefined) throw new Error('Expected a queued capability result.');
  return Promise.resolve(result);
}

const APIS = {
  imports: {
    baseUrl: 'https://api.example.test',
    endpoints: { imports: { id: 'imports', kind: 'http', operations: { submit: OPERATION } } },
    id: 'imports',
    origin: 'external',
    protocol: 'rest',
  },
} satisfies ApiDefinitionRegistry;

const BINDINGS = {
  import: {
    componentId: 'import',
    events: { press: [{ target: { capability: 'api.imports.submit', result: 'importResult' } }] },
  },
} satisfies ComponentDataBindingRegistry;
