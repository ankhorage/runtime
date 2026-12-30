import type {
  EventBinding,
  EventBindingStep,
  EventDispatch,
  RuntimeEventBindingsDispatchArgs,
  SequenceIdentities,
} from '../../types/eventDispatch.js';
import type { WriteSequenceRun } from '../../types/writeSequences.js';
import { resolveWriteSequenceIdentity } from '../writeSequences/resolveWriteSequenceIdentity.js';

import { dispatchDebouncedBindingsAsync } from './dispatchDebouncedBindingsAsync.js';
import { dispatchSequenceWriteAsync } from './dispatchSequenceWriteAsync.js';
import { invokeRuntimeBindingAsync } from './invokeRuntimeBindingAsync.js';
import { isCollectionInvocation } from './isCollectionInvocation.js';
import { isDebouncedInvocation } from './isDebouncedInvocation.js';
import { isSearchTarget } from './isSearchTarget.js';

/*** Dispatches the bindings of one event and reports the outcome of a leading sequence write. */
export async function dispatchRuntimeEventBindingsAsync(
  args: RuntimeEventBindingsDispatchArgs,
): Promise<WriteSequenceRun> {
  const dispatch = createEventDispatch(args);
  cancelDebouncedInvocations(dispatch);
  const result = await dispatchFromAsync(dispatch, 0);
  return { ...result, diagnostics: dispatch.diagnostics };
}

/*** Collects the authored bindings and the identities they carry at the time the event fires. */
function createEventDispatch(args: RuntimeEventBindingsDispatchArgs): EventDispatch {
  const eventName = args.eventName ?? args.event.type.split('.').at(-1) ?? args.event.type;
  const componentEvents = new Map(Object.entries(args.dataBindings ?? {})).get(args.node.id);
  const events = new Map(Object.entries(componentEvents?.events ?? {}));
  const bindings = events.get(eventName) ?? events.get(args.event.type) ?? [];
  return {
    args,
    bindings,
    diagnostics: [],
    dispatchAsync: dispatchRuntimeEventBindingsAsync,
    eventName,
    identities:
      args.sequenceIdentities ??
      bindings.map(({ target }) => resolveSequenceIdentities(target, args)),
    resultSlots: { ...(args.resultSlots ?? {}) },
  };
}

/*** Resolves both sequence identities of an invocation. */
function resolveSequenceIdentities(
  invocation: EventBinding['target'],
  args: RuntimeEventBindingsDispatchArgs,
): SequenceIdentities {
  if (isCollectionInvocation(invocation) || isSearchTarget(invocation)) return {};
  const context = {
    context: args.context,
    event: args.event,
    resultSlots: args.resultSlots,
    stateAdapter: args.stateAdapter,
  };
  return {
    awaited: resolveWriteSequenceIdentity(invocation.awaitSequence, context),
    written: resolveWriteSequenceIdentity(invocation.schedule?.sequence, context),
  };
}

/*** Cancels superseded debounced invocations of this event; sequence writes are never cancelled. */
function cancelDebouncedInvocations({ args, bindings, eventName }: EventDispatch): void {
  for (const [index, { target }] of bindings.entries()) {
    if (!isCollectionInvocation(target) && isDebounced(target)) {
      args.invocationSchedulingContext?.cancel(`${args.node.id}:${eventName}:${index}`);
    }
  }
}

/*** Dispatches bindings in authored order; a later commit failure outranks the leading write. */
async function dispatchFromAsync(
  dispatch: EventDispatch,
  index: number,
): Promise<Pick<WriteSequenceRun, 'errorCode' | 'recommitAsync' | 'status'>> {
  if (index >= dispatch.bindings.length) return { status: 'skipped' };
  const { errorCode, next, recommitAsync, status } = await dispatchBindingAsync(dispatch, index);
  const rest = next === undefined ? undefined : await dispatchFromAsync(dispatch, next);
  if (rest !== undefined && (rest.status === 'failed' || status === undefined)) return rest;
  return { errorCode, recommitAsync, status: status ?? 'skipped' };
}

/*** Routes one binding to the debounce, the durable sequence or an immediate dispatch. */
function dispatchBindingAsync(dispatch: EventDispatch, index: number): Promise<EventBindingStep> {
  const target = dispatch.bindings.at(index)?.target;
  if (target === undefined || isCollectionInvocation(target))
    return invokeRuntimeBindingAsync(dispatch, index);
  if ('schedule' in target && target.schedule !== undefined && 'sequence' in target.schedule)
    return dispatchSequenceWriteAsync(dispatch, index);
  if (isDebounced(target) && dispatch.args.invocationSchedulingContext !== undefined)
    return dispatchDebouncedBindingsAsync(dispatch, index);
  return invokeRuntimeBindingAsync(dispatch, index);
}

/*** A next-page request is never debounced; searches and invocations may declare a delay. */
function isDebounced(target: EventDispatch['bindings'][number]['target']): boolean {
  return (
    !isCollectionInvocation(target) &&
    !('continueSearch' in target) &&
    isDebouncedInvocation(target)
  );
}
