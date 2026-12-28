import type { BindingValue } from '@ankhorage/contracts';

import type { EventBindingStep, EventDispatch } from '../../types/eventDispatch.js';
import type { WriteSequenceResults, WriteSequenceRun } from '../../types/writeSequences.js';

import { createSliceDispatchArgs } from './createSliceDispatchArgs.js';
import { failUndispatchedInvocation } from './failUndispatchedInvocation.js';
import { isCollectionInvocation } from './isCollectionInvocation.js';

/*** Joins a write and its dependent actions to the shared sequence and waits for its outcome. */
export async function dispatchSequenceWriteAsync(
  dispatch: EventDispatch,
  index: number,
): Promise<EventBindingStep> {
  const { args, bindings, diagnostics, identities } = dispatch;
  const { writeSequences } = args;
  const target = bindings.at(index)?.target;
  if (target === undefined || isCollectionInvocation(target)) return {};
  const identity = identities.at(index)?.written;
  if (target.schedule === undefined || identity === undefined || writeSequences === undefined) {
    failUndispatchedInvocation(dispatch, target.capability);
    return {};
  }

  const end = findMemberEnd(dispatch, index);
  const outcome = await writeSequences.scheduleAsync({
    delayMs: target.schedule.delayMs,
    identity,
    operation: { capability: target.capability, nodeId: args.node.id },
    runAsync: (results) => runMemberAsync(dispatch, index, end, results),
  });
  diagnostics.push(...outcome.diagnostics);
  return outcome.status === 'failed' || outcome.status === 'replaced' ? {} : { next: end };
}

/***
 * A member ends before the next sequence write and before a dependent action awaiting its own
 * sequence, because either would wait for the member that contains it.
 */
function findMemberEnd({ bindings, identities }: EventDispatch, writeIndex: number): number {
  const identity = identities.at(writeIndex)?.written;
  const end = bindings.findIndex(
    ({ target }, index) =>
      index > writeIndex &&
      !isCollectionInvocation(target) &&
      (target.schedule?.sequence !== undefined ||
        (target.awaitSequence !== undefined && identities.at(index)?.awaited === identity)),
  );
  return end === -1 ? bindings.length : end;
}

/*** Dispatches a due member against the current state and the results of earlier writes. */
function runMemberAsync(
  dispatch: EventDispatch,
  start: number,
  end: number,
  results: WriteSequenceResults,
): Promise<WriteSequenceRun> {
  const { args, bindings, resultSlots } = dispatch;
  const member = bindings.slice(start, end).map(({ target, when }, offset) => ({
    target:
      offset === 0 && !isCollectionInvocation(target) ? { ...target, schedule: undefined } : target,
    when,
  }));
  return dispatch.dispatchAsync({
    ...createSliceDispatchArgs(dispatch, member, start),
    resultSlots: { ...resultSlots, ...results },
    sequenceMember: true,
    signal: undefined,
    writeResultSlot: (slot: string, value: BindingValue | undefined) => {
      Object.assign(results, { [slot]: value });
      Object.assign(resultSlots, { [slot]: value });
      args.writeResultSlot?.(slot, value);
    },
  });
}
