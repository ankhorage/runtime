import type {
  BindingEventCollectionInvocation,
  BindingInvocation,
  BindingValue,
} from '@ankhorage/contracts';

import {
  executeRuntimeBindingInvocation,
  matchesRuntimeBindingCondition,
  type RuntimeBindingResolutionContext,
  type RuntimeCapabilityExecutionResult,
  type RuntimeOperationFailureDetail,
} from '../../runtimeBindings.js';
import type { EventBinding, EventBindingStep, EventDispatch } from '../../types/eventDispatch.js';

import { createBindingOperation } from './createBindingOperation.js';
import { createCommitFailureStep } from './createCommitFailureStep.js';
import { dispatchSearchBindingAsync } from './dispatchSearchBindingAsync.js';
import { executeRuntimeBindingCollectionInvocationAsync } from './executeRuntimeBindingCollectionInvocationAsync.js';
import { failUndispatchedInvocation } from './failUndispatchedInvocation.js';
import { isCollectionInvocation } from './isCollectionInvocation.js';
import { isSearchTarget } from './isSearchTarget.js';
import { resolveEventOperationErrorCode } from './resolveEventOperationErrorCode.js';

interface Invocation {
  readonly binding: EventBinding & { readonly target: BindingInvocation };
  readonly context: RuntimeBindingResolutionContext;
  readonly dispatch: EventDispatch;
  readonly index: number;
  readonly isCommitStep: boolean;
  readonly isSequenceWrite: boolean;
}

/***
 * Executes one binding now. A dependent invocation first waits for its write sequence, so that its
 * condition and input see the saved state and revision.
 */
export async function invokeRuntimeBindingAsync(
  dispatch: EventDispatch,
  index: number,
): Promise<EventBindingStep> {
  const binding = dispatch.bindings.at(index);
  if (binding === undefined) return {};
  const { target } = binding;
  if (isSearchTarget(target)) return dispatchSearchBindingAsync(dispatch, index, target);
  if (isCollectionInvocation(target))
    return invokeCollectionAsync(dispatch, target, binding.when, index);
  const { recommit, sequenceMember } = dispatch.args;
  const isSequenceWrite = sequenceMember === true && recommit !== true && index === 0;
  const isCommitStep =
    sequenceMember === true && !isSequenceWrite && target.capability.startsWith('state.');
  if (target.awaitSequence !== undefined) {
    const saved = await settleAwaitedSequenceAsync(dispatch, index);
    if (dispatch.args.signal?.aborted) return {};
    if (!saved) {
      failUndispatchedInvocation(dispatch, target.capability);
      return isCommitStep ? createCommitFailureStep(dispatch, index) : {};
    }
  }

  const context = createInvocationContext(dispatch);
  if (!matchesRuntimeBindingCondition(binding.when, context)) return { next: index + 1 };

  const invocation = {
    binding: { ...binding, target },
    context,
    dispatch,
    index,
    isCommitStep,
    isSequenceWrite,
  };
  clearResultSlot(invocation);
  return executeClaimedAsync(invocation);
}

/*** Executes one event collection-write target through its dedicated aggregate-result contract. */
async function invokeCollectionAsync(
  dispatch: EventDispatch,
  target: BindingEventCollectionInvocation,
  when: EventBinding['when'],
  index: number,
): Promise<EventBindingStep> {
  const { args, diagnostics } = dispatch;
  const context = createInvocationContext(dispatch);
  if (!matchesRuntimeBindingCondition(when, context)) return { next: index + 1 };
  context.writeResultSlot?.(target.result, undefined);

  const operation = createBindingOperation(dispatch, target.item.capability, false);
  if (operation.rejected || args.signal?.aborted) return {};
  const cancel = () => operation.cancel();
  args.signal?.addEventListener('abort', cancel, { once: true });

  try {
    const execution = await executeRuntimeBindingCollectionInvocationAsync({
      context,
      diagnostics,
      executionArgs: { event: args.event, node: args.node, signal: args.signal },
      invocation: target,
      resolveFailureCode: (itemDiagnostics) =>
        resolveEventOperationErrorCode(args.apis, target.item.capability, itemDiagnostics),
    });
    if (args.signal?.aborted) {
      cancel();
      return {};
    }
    context.writeResultSlot?.(target.result, createCollectionResultSlotValue(execution.result));
    operation.settle(
      execution.result.status === 'success' || execution.result.status === 'empty',
      execution.failureDetail,
    );
    return { next: index + 1 };
  } catch {
    if (args.signal?.aborted) {
      cancel();
      return {};
    }
    diagnostics.push({
      code: 'adapter-error',
      message: `Capability '${target.item.capability}' could not be completed. Please try again.`,
      severity: 'error',
    });
    operation.settle(false);
    return { next: index + 1 };
  } finally {
    args.signal?.removeEventListener('abort', cancel);
  }
}

/*** Converts the serializable published aggregate to the Runtime binding-value representation. */
function createCollectionResultSlotValue(
  result: Awaited<ReturnType<typeof executeRuntimeBindingCollectionInvocationAsync>>['result'],
): BindingValue {
  return {
    outcomes: result.outcomes.map(createCollectionOutcomeSlotValue),
    source: result.source,
    status: result.status,
  };
}

/*** Converts one published outcome to the recursively serializable binding-value representation. */
function createCollectionOutcomeSlotValue(
  outcome: Awaited<
    ReturnType<typeof executeRuntimeBindingCollectionInvocationAsync>
  >['result']['outcomes'][number],
): BindingValue {
  if (outcome.status === 'success')
    return {
      index: outcome.index,
      item: outcome.item,
      result: outcome.result,
      status: outcome.status,
    };
  return {
    ...(outcome.status === 'error' && outcome.error !== undefined
      ? { error: createCollectionErrorSlotValue(outcome.error) }
      : {}),
    index: outcome.index,
    item: outcome.item,
    status: outcome.status,
  };
}

/*** Converts the contract's safe error projection without exposing an untyped provider response. */
function createCollectionErrorSlotValue(
  error: NonNullable<
    Extract<
      Awaited<
        ReturnType<typeof executeRuntimeBindingCollectionInvocationAsync>
      >['result']['outcomes'][number],
      { status: 'error' }
    >['error']
  >,
): BindingValue {
  return {
    ...(error.code === undefined ? {} : { code: error.code }),
    ...(error.details === undefined ? {} : { details: error.details }),
  };
}

/*** Flushes and awaits the sequence of a dependent invocation and adopts its results. */
async function settleAwaitedSequenceAsync(
  { args, identities, resultSlots }: EventDispatch,
  index: number,
): Promise<boolean> {
  const identity = identities.at(index)?.awaited;
  if (identity === undefined) return false;
  const settlement = await args.writeSequences?.settleAsync(identity);
  if (settlement?.succeeded !== true) return false;
  Object.assign(resultSlots, settlement.resultSlots);
  return true;
}

/*** Exposes the shared result slots of the event to binding resolution and execution. */
function createInvocationContext({
  args,
  resultSlots,
}: EventDispatch): RuntimeBindingResolutionContext {
  return {
    context: args.context,
    event: args.event,
    executeCapability: args.executeCapability,
    resultSlots,
    stateAdapter: args.stateAdapter,
    writeResultSlot: (slot: string, value: BindingValue | undefined) => {
      Object.assign(resultSlots, { [slot]: value });
      args.writeResultSlot?.(slot, value);
    },
  };
}

/*** Resets the declared result; a sequence write keeps it, as its input may read the last one. */
function clearResultSlot({ binding, context, isSequenceWrite }: Invocation): void {
  if (binding.target.result !== undefined && !isSequenceWrite) {
    context.writeResultSlot?.(binding.target.result, undefined);
  }
}

/*** Claims the event operation and executes, cancelling both together with the debounce. */
async function executeClaimedAsync(invocation: Invocation): Promise<EventBindingStep> {
  const { binding, context, dispatch, isSequenceWrite } = invocation;
  const { args, diagnostics } = dispatch;
  const { signal } = args;
  const { capability } = binding.target;
  const operation = createBindingOperation(dispatch, capability, isSequenceWrite);
  if (operation.rejected) return {};
  const cancel = () => operation.cancel();
  if (signal?.aborted) {
    cancel();
    return {};
  }
  signal?.addEventListener('abort', cancel, { once: true });

  try {
    const result = await executeRuntimeBindingInvocation(
      binding.target,
      context,
      { event: args.event, node: args.node, signal },
      diagnostics,
    );
    if (signal?.aborted) {
      cancel();
      return {};
    }
    const errorCode = operation.settle(result?.ok === true, getFailureDetail(result));
    return createStep(invocation, result?.ok === true, errorCode);
  } catch {
    if (signal?.aborted) {
      cancel();
      return {};
    }
    diagnostics.push({
      code: 'adapter-error',
      message: `Capability '${capability}' could not be completed. Please try again.`,
      severity: 'error',
    });
    const errorCode = operation.settle(false);
    if (invocation.isCommitStep) return createCommitFailureStep(dispatch, invocation.index);
    return isSequenceWrite ? { errorCode, status: 'failed' } : {};
  } finally {
    signal?.removeEventListener('abort', cancel);
  }
}

/*** Returns a detail only from the explicit failure branch of an execution result. */
function getFailureDetail(
  result: RuntimeCapabilityExecutionResult | undefined,
): RuntimeOperationFailureDetail | undefined {
  return result?.ok === false ? result.failureDetail : undefined;
}

/*** A failed sequence write or commit step blocks the dependent actions. */
function createStep(
  invocation: Invocation,
  succeeded: boolean,
  errorCode: string | undefined,
): EventBindingStep {
  const { dispatch, index, isCommitStep, isSequenceWrite } = invocation;
  if (isCommitStep && !succeeded) return createCommitFailureStep(dispatch, index);
  if (!isSequenceWrite) return { next: index + 1 };
  return succeeded ? { next: index + 1, status: 'succeeded' } : { errorCode, status: 'failed' };
}
