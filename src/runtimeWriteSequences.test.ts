import { describe, expect, test } from 'bun:test';

import type {
  BindingInvocation,
  ComponentDataBindingRegistry,
  StateAdapter,
} from '@ankhorage/contracts';

import { createWriteSequences } from './features/writeSequences/createWriteSequences.js';
import { dispatchRuntimeComponentEvent } from './runtimeActionRegistry.js';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
} from './runtimeBindings.js';
import { createRuntimeEventOperationLifecycle } from './runtimeEventOperationLifecycle.js';
import type { RuntimeEventOperationState } from './runtimeEventOperationLifecycle.js';
import { createRuntimeInvocationSchedulingContext } from './runtimeInvocationScheduling.js';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter.js';

const sequenceId = { capability: 'state.editor', path: 'sequenceId' } as const;

const write: BindingInvocation = {
  capability: 'api.drafts.update',
  input: {
    values: { capability: 'state.editor', path: 'values' },
    revision: { capability: 'state.editor', path: 'revision' },
  },
  result: 'saved',
};

const storeRevision: BindingInvocation = {
  capability: 'state.set',
  input: {
    path: { kind: 'literal', value: 'editor.revision' },
    value: { capability: 'api.drafts.update', path: 'revision', result: 'saved' },
  },
};

const publish: BindingInvocation = {
  capability: 'api.drafts.publish',
  awaitSequence: sequenceId,
};

describe('binding write sequence dispatch', () => {
  test('coalesces pending changes of different editor events into one write', async () => {
    const editor = createEditor('coalesce');

    const title = editor.fire('title');
    editor.set('values', { body: 'b', title: 'a' });
    const body = editor.fire('body');
    await Promise.all([title, body]);

    expect(editor.calls).toEqual([
      {
        capability: 'api.drafts.update',
        input: { revision: 1, values: { body: 'b', title: 'a' } },
      },
    ]);
  });

  test('serializes writes and resolves state and revision only at dispatch', async () => {
    const editor = createEditor('serialize', { manual: true });

    const first = editor.fire('title');
    await editor.waitForCalls(1);
    editor.set('values', 'second');
    const second = editor.fire('body');
    editor.set('values', 'third');
    const third = editor.fire('title');
    await sleep(20);
    expect(editor.calls).toHaveLength(1);

    editor.settle(true);
    await editor.waitForCalls(2);
    editor.settle(true);
    await Promise.all([first, second, third]);

    expect(editor.calls[1]?.input).toEqual({ revision: 2, values: 'third' });
    expect(editor.signals).toEqual([undefined, undefined]);
  });

  test('holds dependent actions until the flushed write succeeded', async () => {
    const editor = createEditor('await', { manual: true, delayMs: 60_000 });

    const saving = editor.fire('title');
    const publishing = editor.fire('publish');
    await editor.waitForCalls(1);
    const later = editor.fire('body');
    editor.settle(true);
    await editor.waitForCalls(2);
    expect(editor.capabilities()).toEqual(['api.drafts.update', 'api.drafts.update']);
    editor.settle(true);
    await editor.waitForCalls(3);
    editor.settle(true);
    await Promise.all([saving, publishing, later]);

    expect(editor.capabilities()[2]).toBe('api.drafts.publish');
  });
});

describe('binding write sequence failures and lifetime', () => {
  test('blocks dependent actions after a failed write and recovers with the next one', async () => {
    const editor = createEditor('failure', { manual: true });

    const saving = editor.fire('saveAndPublish');
    await editor.waitForCalls(1);
    editor.settle(false);
    await saving;
    const blocked = await editor.fire('publish');

    expect(editor.capabilities()).toEqual(['api.drafts.update']);
    expect(blocked[0]?.severity).toBe('error');
    expect(editor.operation()?.status).toBe('error');

    const retry = editor.fire('saveAndPublish');
    await editor.waitForCalls(2);
    editor.settle(true);
    await editor.waitForCalls(3);
    editor.settle(true);
    await retry;

    expect(editor.capabilities()[2]).toBe('api.drafts.publish');
  });

  test('keeps a pending write when its component scheduler is disposed', async () => {
    const editor = createEditor('unmount');

    const saving = editor.fire('title');
    editor.scheduling.dispose();
    await saving;

    expect(editor.capabilities()).toEqual(['api.drafts.update']);
  });

  test('does not dispatch a write without a resolvable identity', async () => {
    const editor = createEditor('invalid');
    editor.set('sequenceId', '');

    const diagnostics = await editor.fire('saveAndPublish');

    expect(editor.calls).toEqual([]);
    expect(diagnostics[0]?.severity).toBe('error');
  });
});

describe('binding write sequence ownership', () => {
  test('isolates application instances that author the same identity', async () => {
    const first = createEditor('draft', { manual: true });
    const second = createEditor('draft', { manual: true });

    const firstSaving = first.fire('title');
    const secondSaving = second.fire('title');
    await first.waitForCalls(1);
    await second.waitForCalls(1);
    first.settle(false);
    await firstSaving;
    const publishing = second.fire('publish');
    second.settle(true);
    await second.waitForCalls(2);
    second.settle(true);
    await Promise.all([secondSaving, publishing]);

    expect(second.capabilities()).toEqual(['api.drafts.update', 'api.drafts.publish']);
    expect(first.writeSequences.getState().status).toBe('error');
    expect(second.writeSequences.getState().status).toBe('success');
  });
});

describe('binding write sequence guards and concurrency', () => {
  test('evaluates a dependent condition against the state saved by the awaited write', async () => {
    const editor = createEditor('guard', { manual: true });

    const saving = editor.fire('title');
    const publishing = editor.fire('publishSaved');
    const stale = editor.fire('publishUnsaved');
    await editor.waitForCalls(1);
    editor.settle(true);
    await editor.waitForCalls(2);
    editor.settle(true);
    await Promise.all([saving, publishing, stale]);

    expect(editor.capabilities()).toEqual(['api.drafts.update', 'api.drafts.publish']);
  });

  test('accepts editor input during a write and keeps reporting it as saving', async () => {
    const editor = createEditor('typing', { manual: true });

    const first = editor.fire('type');
    await editor.waitForCalls(1);
    const second = editor.fire('type');

    expect(await Promise.race([second, sleep(20).then(() => 'pending')])).toBe('pending');
    expect(editor.writeSequences.getState()).toMatchObject({
      capability: 'api.drafts.update',
      status: 'loading',
    });
    editor.settle(true);
    await editor.waitForCalls(2);
    editor.settle(true);
    await Promise.all([first, second]);

    expect(editor.writeSequences.getState().status).toBe('success');
  });
});

describe('binding write sequence single flight', () => {
  test('stays single-flight for other invocations of an event holding a write', async () => {
    const editor = createEditor('flight', { manual: true });

    const refreshing = editor.fire('refresh');
    await editor.waitForCalls(1);
    await editor.fire('refreshAndSave');

    expect(editor.capabilities()).toEqual(['api.drafts.read']);
    editor.settle(true);
    await refreshing;
  });

  test('dispatches a double-pressed dependent action once', async () => {
    const editor = createEditor('double', { manual: true });

    const saving = editor.fire('title');
    const first = editor.fire('publish');
    const second = editor.fire('publish');
    await editor.waitForCalls(1);
    editor.settle(true);
    await editor.waitForCalls(2);
    editor.settle(true);
    await Promise.all([saving, first, second]);

    expect(editor.capabilities()).toEqual(['api.drafts.update', 'api.drafts.publish']);
  });
});

/*** Applies state writes and records API calls, optionally leaving them open for the test. */
function createDraftApi(stateAdapter: StateAdapter, manual: boolean) {
  const calls: { capability: string; input: unknown }[] = [];
  const signals: (AbortSignal | undefined)[] = [];
  const pending: ((ok: boolean) => void)[] = [];

  const executeCapability = (
    args: RuntimeCapabilityExecutionArgs,
  ): Promise<RuntimeCapabilityExecutionResult> => {
    if (args.capability === 'state.set') {
      const input = args.input as { path: string; value: number };
      stateAdapter.set(input.path, input.value);
      return Promise.resolve({ ok: true, data: input.value });
    }
    calls.push({ capability: args.capability, input: args.input });
    signals.push(args.signal);
    const revision = calls.length + 1;
    const result = (ok: boolean): RuntimeCapabilityExecutionResult =>
      ok ? { ok, data: { revision } } : { ok, diagnostics: [] };
    return manual
      ? new Promise((resolve) => pending.push((ok) => resolve(result(ok))))
      : Promise.resolve(result(true));
  };

  return { calls, executeCapability, pending, signals };
}

/*** Authors the editor events sharing one write sequence. */
function createEditorEvents(delayMs: number) {
  const saved: BindingInvocation = {
    ...write,
    schedule: { kind: 'debounce', delayMs, sequence: sequenceId },
  };
  const savedRevision = { capability: 'state.editor', path: 'revision' } as const;
  const whenRevision = (value: number) => ({
    operator: 'eq' as const,
    source: savedRevision,
    value: { kind: 'literal' as const, value },
  });
  const refresh: BindingInvocation = { capability: 'api.drafts.read' };
  const discard: BindingInvocation = { ...publish, capability: 'api.drafts.discard' };
  const type: BindingInvocation = {
    capability: 'state.set',
    input: {
      path: { kind: 'literal', value: 'editor.values' },
      value: { kind: 'literal', value: 'typed' },
    },
  };
  return {
    body: [{ target: saved }, { target: storeRevision }],
    publishSaved: [{ target: publish, when: whenRevision(2) }],
    publishUnsaved: [{ target: discard, when: whenRevision(1) }],
    refresh: [{ target: refresh }],
    refreshAndSave: [{ target: refresh }, { target: saved }],
    type: [{ target: type }, { target: saved }, { target: storeRevision }],
    publish: [{ target: publish }],
    saveAndPublish: [{ target: saved }, { target: storeRevision }, { target: publish }],
    title: [{ target: saved }, { target: storeRevision }],
  };
}

/*** Creates an editor whose state and API writes are controlled by the test. */
function createEditor(
  identity: string,
  options: { readonly delayMs?: number; readonly manual?: boolean } = {},
) {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { editor: { sequenceId: identity, revision: 1, values: 'first' } },
  });
  const api = createDraftApi(stateAdapter, options.manual === true);
  const { calls, executeCapability, pending, signals } = api;
  const operations: RuntimeEventOperationState[] = [];
  const eventOperationLifecycle = createRuntimeEventOperationLifecycle((state) =>
    operations.push(state),
  );
  const scheduling = createRuntimeInvocationSchedulingContext();
  const events = createEditorEvents(options.delayMs ?? 5);
  const writeSequences = createWriteSequences();
  const dataBindings: ComponentDataBindingRegistry = { editor: { componentId: 'editor', events } };

  return {
    calls,
    signals,
    scheduling,
    writeSequences,
    capabilities: () => calls.map((call) => call.capability),
    operation: () => operations.at(-1),
    set: (key: string, value: Record<string, string> | string) =>
      stateAdapter.set(['editor', key], value),
    settle: (ok: boolean) => pending.shift()?.(ok),
    fire: (eventName: keyof typeof events) =>
      dispatchRuntimeComponentEvent({
        dataBindings,
        event: { payload: {}, sourceNodeId: 'editor', type: eventName },
        eventName,
        eventOperationLifecycle,
        executeCapability,
        invocationSchedulingContext: scheduling,
        node: { id: 'editor', type: 'Editor' },
        stateAdapter,
        writeSequences,
      }),
    waitForCalls: async (count: number) => {
      while (calls.length < count) await sleep(1);
    },
  };
}

/*** Lets debounce delays and queued dispatches progress. */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
