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
  /** Outstanding commit steps of a saved write; no further write may run before they succeed. */
  recommitAsync?: WriteSequenceRun['recommitAsync'];
}

interface Registry {
  readonly listeners: Set<() => void>;
  readonly sequences: Map<string, Sequence>;
  state: RuntimeEventOperationState;
  /** The most recently settled write of any sequence. */
  outcome?: {
    readonly failed: boolean;
    readonly operation: WriteSequenceMember['operation'];
    readonly errorCode?: string;
  };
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
  void runMemberAsync(pending, sequence).then((run) => {
    sequence.running = false;
    sequence.recommitAsync = run.recommitAsync;
    if (run.status !== 'skipped') {
      sequence.failed = run.status === 'failed';
      registry.outcome = {
        errorCode: run.errorCode,
        failed: sequence.failed,
        operation: sequence.operation,
      };
    }
    pending.complete(run);
    advanceSequence(registry, identity, sequence);
    publishState(registry, sequence.operation);
  });
}

/***
 * Publishes the instance-wide save state: saving, otherwise the most recently settled write. A
 * failure stays with its sequence and does not hide a later save of another one.
 */
function publishState(registry: Registry, latest: WriteSequenceMember['operation']): void {
  const active = [...registry.sequences.values()].some(
    ({ pending, running }) => running || pending !== undefined,
  );
  const { outcome } = registry;

  if (active) {
    registry.state = { ...latest, errorMessage: '', loading: true, status: 'loading' };
  } else if (outcome === undefined) {
    registry.state = IDLE_RUNTIME_EVENT_OPERATION_STATE;
  } else {
    const errorMessage = outcome.failed ? resolveRuntimeEventOperationErrorMessage([]) : '';
    const status = outcome.failed ? 'error' : 'success';
    const { errorCode, operation } = outcome;
    const code = errorCode === undefined ? {} : { errorCode };
    registry.state = { ...operation, ...code, errorMessage, loading: false, status };
  }
  for (const listener of registry.listeners) listener();
}

/***
 * Runs one member after any outstanding commit steps, turning an unexpected rejection into an
 * observable failed write.
 */
async function runMemberAsync(
  member: PendingMember,
  sequence: Sequence,
): Promise<WriteSequenceRun> {
  try {
    const recommit = await sequence.recommitAsync?.();
    if (recommit?.status === 'failed') {
      return { ...recommit, recommitAsync: recommit.recommitAsync ?? sequence.recommitAsync };
    }
    sequence.recommitAsync = undefined;
    return await member.runAsync(sequence.results);
  } catch {
    return {
      diagnostics: [
        {
          code: 'adapter-error',
          message: 'The write could not be completed. Please try again.',
          severity: 'error',
        },
      ],
      recommitAsync: sequence.recommitAsync,
      status: 'failed',
    };
  }
}
