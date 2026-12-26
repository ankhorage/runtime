import { describe, expect, test } from 'bun:test';

import type {
  ApiDefinitionRegistry,
  BindingInvocation,
  ComponentDataBindingRegistry,
  DataSourceDiagnostic,
} from '@ankhorage/contracts';

import { createWriteSequences } from './features/writeSequences/createWriteSequences.js';
import { dispatchRuntimeComponentEvent } from './runtimeActionRegistry.js';
import type { RuntimeCapabilityExecutionResult } from './runtimeBindings.js';
import { createRuntimeEventOperationLifecycle } from './runtimeEventOperationLifecycle.js';
import type { RuntimeEventOperationState } from './runtimeEventOperationLifecycle.js';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter.js';

const GENERIC_MESSAGE = 'The operation could not be completed. Please try again.';

describe('runtime.eventOperation error code', () => {
  test('exposes only the declared code and keeps the generic message', async () => {
    const editor = createEditor();

    const diagnostics = await editor.fire('publish', failure('past_local_time'));

    expect(editor.operation()).toMatchObject({
      errorCode: 'past_local_time',
      errorMessage: GENERIC_MESSAGE,
      status: 'error',
    });
    expect(diagnostics).toEqual(failure('past_local_time').diagnostics ?? []);
    expect(JSON.stringify(editor.operation())).not.toContain('private server detail');
  });

  test('exposes a declared conflict code and keeps the generic message', async () => {
    const editor = createEditor();

    await editor.fire('publish', failure('already_published'));

    expect(editor.operation()).toMatchObject({
      errorCode: 'already_published',
      errorMessage: GENERIC_MESSAGE,
      status: 'error',
    });
    expect(JSON.stringify(editor.operation())).not.toContain('private server detail');
  });

  test.each([
    ['an undeclared code', 'publish', 'quota_exceeded'],
    ['a transport category', 'publish', 'adapter-error'],
    ['a code declared by another operation', 'update', 'past_local_time'],
    ['a conflict code declared by another operation', 'update', 'already_published'],
    ['an operation without declaration', 'remove', 'past_local_time'],
    ['a capability outside the API namespace', 'custom', 'past_local_time'],
  ])('withholds %s', async (_name, event, code) => {
    const editor = createEditor();

    await editor.fire(event, failure(code));

    expect(editor.operation()?.status).toBe('error');
    expect(editor.operation()?.errorMessage).toBe(GENERIC_MESSAGE);
    expect(editor.operation()).not.toHaveProperty('errorCode');
  });

  test('ignores declared codes reported with a non-error severity', async () => {
    const editor = createEditor();

    await editor.fire('publish', failure('past_local_time', 'warning'));

    expect(editor.operation()).not.toHaveProperty('errorCode');
  });

  test('drops a conflict code with the next operation and after its success', async () => {
    const editor = createEditor();

    await editor.fire('publish', failure('already_published'));
    await editor.fire('publish', { ok: true, data: {} });

    expect(editor.states.slice(-2).map(({ status }) => status)).toEqual(['loading', 'success']);
    expect(editor.states.slice(-2).some((state) => 'errorCode' in state)).toBe(false);
  });
});

describe('runtime.eventOperation error code of write sequences', () => {
  test('keeps the code of a failed write until the sequence saves again', async () => {
    const editor = createEditor();

    await editor.fire('save', failure('past_local_time'));
    expect(editor.durable()).toMatchObject({ errorCode: 'past_local_time', status: 'error' });
    expect(editor.operation()?.errorCode).toBe('past_local_time');

    await editor.fire('save', { ok: true, data: {} });
    expect(editor.durable().status).toBe('success');
    expect(editor.durable()).not.toHaveProperty('errorCode');
  });

  test('does not carry a code into a later uncoded or unrelated failure', async () => {
    const editor = createEditor();

    await editor.fire('save', failure('past_local_time'));
    await editor.fire('save', failure('unknown_code'));
    expect(editor.durable().status).toBe('error');
    expect(editor.durable()).not.toHaveProperty('errorCode');

    await editor.fire('save', failure('past_local_time'));
    await editor.fire('saveOther', { ok: true, data: {} });
    expect(editor.durable().status).toBe('success');
    expect(editor.durable()).not.toHaveProperty('errorCode');
  });
});

/** Declares one API whose operations allow different validation and conflict error codes. */
function createApis(): ApiDefinitionRegistry {
  const operation = (
    id: string,
    validationCodes?: readonly string[],
    conflictCodes?: readonly string[],
  ) => ({
    id,
    intent: 'update' as const,
    protocol: 'rest' as const,
    ...(validationCodes === undefined
      ? {}
      : { validationError: { codePath: 'error.code', codes: validationCodes } }),
    ...(conflictCodes === undefined
      ? {}
      : { conflictError: { codePath: 'error.code', codes: conflictCodes } }),
  });
  return {
    posts: {
      baseUrl: 'https://api.example.test',
      endpoints: {
        posts: {
          id: 'posts',
          kind: 'rest',
          operations: {
            publish: operation('publish', ['past_local_time'], ['already_published']),
            remove: operation('remove'),
            update: operation('update', ['stale_revision'], ['stale_conflict']),
          },
        },
      },
      id: 'posts',
      origin: 'external',
      protocol: 'rest',
    },
  };
}

function createEditor() {
  const save = (identity: string): BindingInvocation => ({
    capability: 'api.posts.publish',
    schedule: { kind: 'debounce', delayMs: 1, sequence: { kind: 'literal', value: identity } },
  });
  const events: Record<string, BindingInvocation> = {
    custom: { capability: 'application.publish' },
    publish: { capability: 'api.posts.publish' },
    remove: { capability: 'api.posts.remove' },
    save: save('draft'),
    saveOther: save('other'),
    update: { capability: 'api.posts.update' },
  };
  const dataBindings: ComponentDataBindingRegistry = {
    editor: {
      componentId: 'editor',
      events: Object.fromEntries(
        Object.entries(events).map(([name, target]) => [name, [{ target }]]),
      ),
    },
  };
  const states: RuntimeEventOperationState[] = [];
  const lifecycle = createRuntimeEventOperationLifecycle((state) => states.push(state));
  const writeSequences = createWriteSequences();
  const apis = createApis();
  const stateAdapter = createRuntimeMemoryStateAdapter();

  return {
    states,
    durable: () => writeSequences.getState(),
    operation: () => states.at(-1),
    fire: (eventName: string, result: RuntimeCapabilityExecutionResult) =>
      dispatchRuntimeComponentEvent({
        apis,
        dataBindings,
        event: { type: `editor.${eventName}`, payload: {}, sourceNodeId: 'editor' },
        eventName,
        eventOperationLifecycle: lifecycle,
        executeCapability: () => Promise.resolve(result),
        node: { id: 'editor', type: 'Editor' },
        stateAdapter,
        writeSequences,
      }),
  };
}

function failure(
  code: string,
  severity: DataSourceDiagnostic['severity'] = 'error',
): RuntimeCapabilityExecutionResult {
  return { ok: false, diagnostics: [{ code, message: 'private server detail', severity }] };
}
