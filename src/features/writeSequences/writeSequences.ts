import { createDebouncedTask } from '@ankhorage/utility/scheduling';

import type {
  WriteSequenceMember,
  WriteSequenceOutcome,
  WriteSequenceResults,
  WriteSequenceRun,
  WriteSequences,
  WriteSequenceSettlement,
} from '../../types/writeSequences.js';

/***
 * The durable-write sequences of this application instance. They are deliberately not owned by any
 * component or renderer, so admitted and pending writes survive unmounting and route changes.
 */
export const writeSequences: WriteSequences = createWriteSequences();

interface PendingMember {
  delayElapsed: boolean;
  readonly runAsync: WriteSequenceMember['runAsync'];
  cancelDelay(): void;
  complete(outcome: WriteSequenceOutcome): void;
}

interface Sequence {
  failed: boolean;
  results: WriteSequenceResults;
  running: boolean;
  waiters: ((settlement: WriteSequenceSettlement) => void)[];
  pending?: PendingMember;
}

type Sequences = Map<string, Sequence>;

/*** Creates a registry holding at most one running and one pending write per sequence identity. */
function createWriteSequences(): WriteSequences {
  const sequences: Sequences = new Map();

  return {
    scheduleAsync: (member) => scheduleMemberAsync(sequences, member),
    settleAsync(identity) {
      const sequence = sequences.get(identity);
      if (sequence === undefined) return Promise.resolve({ resultSlots: {}, succeeded: true });

      return new Promise((resolve) => {
        sequence.waiters.push(resolve);
        advanceSequence(sequences, identity, sequence);
      });
    },
  };
}

/*** Replaces the pending member of a sequence and restarts its delay. */
function scheduleMemberAsync(
  sequences: Sequences,
  { delayMs, identity, runAsync }: WriteSequenceMember,
): Promise<WriteSequenceOutcome> {
  const sequence = sequences.get(identity) ?? {
    failed: false,
    results: {},
    running: false,
    waiters: [],
  };
  sequences.set(identity, sequence);
  sequence.pending?.cancelDelay();
  sequence.pending?.complete({ diagnostics: [], status: 'replaced' });

  return new Promise((complete) => {
    const delay = createDebouncedTask<ReturnType<typeof setTimeout>>(
      () => {
        if (sequence.pending === undefined) return;
        sequence.pending.delayElapsed = true;
        advanceSequence(sequences, identity, sequence);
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
    advanceSequence(sequences, identity, sequence);
  });
}

/*** Dispatches the due pending member, or reports the settled sequence to its waiters. */
function advanceSequence(sequences: Sequences, identity: string, sequence: Sequence): void {
  if (sequence.running) return;
  const { pending } = sequence;

  if (pending === undefined) {
    const settlement = { resultSlots: sequence.results, succeeded: !sequence.failed };
    const { waiters } = sequence;
    sequence.waiters = [];
    sequence.results = {};
    // A failed sequence is retained so that later dependent actions stay blocked.
    if (!sequence.failed) sequences.delete(identity);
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
    pending.complete(run);
    advanceSequence(sequences, identity, sequence);
  });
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
