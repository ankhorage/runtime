import { createDebouncedTask } from '@ankhorage/utility/scheduling';

import {
  IDLE_RUNTIME_EVENT_OPERATION_STATE,
  resolveRuntimeEventOperationErrorMessage,
  type RuntimeEventOperationState,
} from '../../runtimeEventOperationLifecycle.js';
import type {
  WriteSequenceMember,
  WriteSequenceOutcome,
  WriteSequenceResults,
  WriteSequenceRun,
  WriteSequences,
  WriteSequenceSettlement,
} from '../../types/writeSequences.js';

/***
 * Creates the durable-write sequences of one application instance. A provider or root renderer owns
 * them, so admitted and pending writes survive component unmounting and route changes.
 */
export function createWriteSequences(): WriteSequences {
  const registry: Registry = {
    listeners: new Set(),
    saved: false,
    sequences: new Map(),
    state: IDLE_RUNTIME_EVENT_OPERATION_STATE,
  };

  return {
    getState: () => registry.state,
    scheduleAsync: (member) => scheduleMemberAsync(registry, member),
    settleAsync(identity) {
      const sequence = registry.sequences.get(identity);
      if (sequence === undefined) return Promise.resolve({ resultSlots: {}, succeeded: true });

      return new Promise((resolve) => {
        sequence.waiters.push(resolve);
        advanceSequence(registry, identity, sequence);
      });
    },
    subscribe(listener) {
      registry.listeners.add(listener);
      return () => {
        registry.listeners.delete(listener);
      };
    },
  };
}

interface PendingMember {
  delayElapsed: boolean;
  readonly runAsync: WriteSequenceMember['runAsync'];
  cancelDelay(): void;
  complete(outcome: WriteSequenceOutcome): void;
}

interface Sequence {
  failed: boolean;
  operation: WriteSequenceMember['operation'];
  results: WriteSequenceResults;
  running: boolean;
  waiters: ((settlement: WriteSequenceSettlement) => void)[];
  pending?: PendingMember;
}

interface Registry {
  readonly listeners: Set<() => void>;
  /** Whether any write of this instance has been saved. */
  saved: boolean;
  readonly sequences: Map<string, Sequence>;
  state: RuntimeEventOperationState;
}

/*** Replaces the pending member of a sequence and restarts its delay. */
function scheduleMemberAsync(
  registry: Registry,
  { delayMs, identity, operation, runAsync }: WriteSequenceMember,
): Promise<WriteSequenceOutcome> {
  const sequence = registry.sequences.get(identity) ?? {
    failed: false,
    operation,
    results: {},
    running: false,
    waiters: [],
  };
  registry.sequences.set(identity, sequence);
  sequence.operation = operation;
  sequence.pending?.cancelDelay();
  sequence.pending?.complete({ diagnostics: [], status: 'replaced' });

  return new Promise((complete) => {
    const delay = createDebouncedTask<ReturnType<typeof setTimeout>>(
      () => {
        if (sequence.pending === undefined) return;
        sequence.pending.delayElapsed = true;
        advanceSequence(registry, identity, sequence);
      },
      {
        cancel: (handle) => globalThis.clearTimeout(handle),
        schedule: (callback, timeoutMs) => globalThis.setTimeout(callback, timeoutMs),
      },
      delayMs,
    );
    sequence.pending = {
      cancelDelay: () => delay.cancel(),
      complete,
      delayElapsed: false,
      runAsync,
    };
    delay.request();
    advanceSequence(registry, identity, sequence);
    publishState(registry, operation);
  });
}

/*** Dispatches the due pending member, or reports the settled sequence to its waiters. */
function advanceSequence(registry: Registry, identity: string, sequence: Sequence): void {
  if (sequence.running) return;
  const { pending } = sequence;

  if (pending === undefined) {
    const settlement = { resultSlots: sequence.results, succeeded: !sequence.failed };
    const { waiters } = sequence;
    sequence.waiters = [];
    sequence.results = {};
    // A failed sequence is retained so that later dependent actions stay blocked.
    if (!sequence.failed) registry.sequences.delete(identity);
    for (const resolve of waiters) resolve(settlement);
    return;
  }

  if (!pending.delayElapsed && sequence.waiters.length === 0) return;
  pending.cancelDelay();
  sequence.pending = undefined;
  sequence.running = true;
  void runMemberAsync(pending, sequence.results).then((run) => {
    sequence.running = false;
    if (run.status !== 'skipped') sequence.failed = run.status === 'failed';
    if (run.status === 'succeeded') registry.saved = true;
    pending.complete(run);
    advanceSequence(registry, identity, sequence);
    publishState(registry, sequence.operation);
  });
}

/*** Publishes the instance-wide save state: saving, then an unresolved failure, then saved. */
function publishState(registry: Registry, latest: WriteSequenceMember['operation']): void {
  const sequences = [...registry.sequences.values()];
  const active = sequences.find(({ pending, running }) => running || pending !== undefined);
  const failed = sequences.find((sequence) => sequence.failed);

  if (active !== undefined) {
    registry.state = { ...latest, errorMessage: '', loading: true, status: 'loading' };
  } else if (failed !== undefined) {
    const errorMessage = resolveRuntimeEventOperationErrorMessage([]);
    registry.state = { ...failed.operation, errorMessage, loading: false, status: 'error' };
  } else {
    registry.state = registry.saved
      ? { ...latest, errorMessage: '', loading: false, status: 'success' }
      : IDLE_RUNTIME_EVENT_OPERATION_STATE;
  }
  for (const listener of registry.listeners) listener();
}

/*** Runs one member, turning an unexpected rejection into an observable failed write. */
async function runMemberAsync(
  member: PendingMember,
  results: WriteSequenceResults,
): Promise<WriteSequenceRun> {
  try {
    return await member.runAsync(results);
  } catch {
    return {
      diagnostics: [
        {
          code: 'adapter-error',
          message: 'The write could not be completed. Please try again.',
          severity: 'error',
        },
      ],
      status: 'failed',
    };
  }
}
