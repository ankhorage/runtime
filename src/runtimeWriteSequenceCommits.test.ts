import { describe, expect, test } from 'bun:test';

import type { BindingInvocation, ComponentDataBindingRegistry } from '@ankhorage/contracts';

import { createWriteSequences } from './features/writeSequences/createWriteSequences.js';
import { dispatchRuntimeComponentEvent } from './runtimeActionRegistry.js';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
} from './runtimeBindings.js';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter.js';

const sequence = { capability: 'state.editor', path: 'sequenceId' } as const;

const save: BindingInvocation = {
  capability: 'api.drafts.update',
  input: { revision: { capability: 'state.editor', path: 'revision' } },
  result: 'saved',
  schedule: { kind: 'debounce', delayMs: 1, sequence },
};

/*** Authors a state step storing one field of the saved draft. */
function store(field: 'draftId' | 'revision'): BindingInvocation {
  return {
    capability: 'state.set',
    input: {
      path: { kind: 'literal', value: `editor.${field}` },
      value: { capability: 'api.drafts.update', path: field, result: 'saved' },
    },
  };
}

const publish: BindingInvocation = { capability: 'api.drafts.publish', awaitSequence: sequence };

const events = {
  publish: [{ target: publish }],
  save: [{ target: save }, { target: store('revision') }, { target: store('draftId') }],
  saveAndPublish: [{ target: save }, { target: store('revision') }, { target: publish }],
};

describe('binding write sequence commit failures', () => {
  test.each(['editor.revision', 'editor.draftId'])(
    'does not settle successfully while %s cannot be stored',
    async (path) => {
      const editor = createEditor();
      editor.rejectedPaths.add(path);

      await editor.fire('save');

      expect(editor.writeSequences.getState().status).toBe('error');
      expect((await editor.writeSequences.settleAsync('first')).succeeded).toBe(false);
    },
  );

  test('withholds dependent writes and actions from the stale revision', async () => {
    const editor = createEditor();
    editor.rejectedPaths.add('editor.revision');

    const saving = editor.fire('saveAndPublish');
    await editor.waitForCalls(1);
    const pending = editor.fire('save');
    const awaiting = editor.fire('publish');
    const [, , blocked] = await Promise.all([saving, pending, awaiting]);

    expect(editor.calls).toEqual([{ capability: 'api.drafts.update', input: { revision: 1 } }]);
    expect(blocked.at(-1)?.severity).toBe('error');
  });

  test('stores the outstanding revision and identity before the next write', async () => {
    const editor = createEditor();
    editor.rejectedPaths.add('editor.revision');
    await editor.fire('save');
    editor.rejectedPaths.clear();

    await editor.fire('save');

    expect(editor.calls[1]?.input).toEqual({ revision: 2 });
    expect(editor.read('editor.draftId')).toBe('draft-3');
    expect((await editor.writeSequences.settleAsync('first')).succeeded).toBe(true);
    expect(editor.writeSequences.getState().status).toBe('success');
  });
});

describe('binding write sequence outcomes', () => {
  test('keeps a failure with its sequence without hiding a later save of another', async () => {
    const editor = createEditor();
    editor.rejectedPaths.add('editor.revision');
    await editor.fire('save');
    editor.rejectedPaths.clear();
    editor.write('editor.sequenceId', 'second');

    await editor.fire('save');

    expect(editor.writeSequences.getState().status).toBe('success');
    expect((await editor.writeSequences.settleAsync('second')).succeeded).toBe(true);
    expect((await editor.writeSequences.settleAsync('first')).succeeded).toBe(false);
  });
});

/*** Creates an editor whose API succeeds and whose state writes can be rejected. */
function createEditor() {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { editor: { revision: 1, sequenceId: 'first' } },
  });
  const calls: { capability: string; input: unknown }[] = [];
  const rejectedPaths = new Set<string>();
  const writeSequences = createWriteSequences();
  const dataBindings: ComponentDataBindingRegistry = { editor: { componentId: 'editor', events } };
  const executeCapability = (
    args: RuntimeCapabilityExecutionArgs,
  ): Promise<RuntimeCapabilityExecutionResult> => {
    if (args.capability === 'state.set') {
      const input = args.input as { path: string; value: string };
      if (rejectedPaths.has(input.path)) return Promise.resolve({ ok: false, diagnostics: [] });
      stateAdapter.set(input.path, input.value);
      return Promise.resolve({ ok: true, data: input.value });
    }
    calls.push({ capability: args.capability, input: args.input });
    const revision = calls.length + 1;
    return Promise.resolve({ ok: true, data: { draftId: `draft-${revision}`, revision } });
  };

  return {
    calls,
    rejectedPaths,
    writeSequences,
    read: (path: string) => {
      const result = stateAdapter.get(path);
      return result.ok ? result.data : undefined;
    },
    write: (path: string, value: string) => stateAdapter.set(path, value),
    fire: (eventName: keyof typeof events) =>
      dispatchRuntimeComponentEvent({
        dataBindings,
        event: { payload: {}, sourceNodeId: 'editor', type: eventName },
        eventName,
        executeCapability,
        node: { id: 'editor', type: 'Editor' },
        stateAdapter,
        writeSequences,
      }),
    waitForCalls: async (count: number) => {
      while (calls.length < count) await new Promise((resolve) => setTimeout(resolve, 1));
    },
  };
}
