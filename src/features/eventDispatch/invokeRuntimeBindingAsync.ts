import type { BindingValue } from '@ankhorage/contracts';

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
import { failUndispatchedInvocation } from './failUndispatchedInvocation.js';

interface Invocation {
  readonly binding: EventBinding;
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
  const { recommit, sequenceMember } = dispatch.args;
  const isSequenceWrite = sequenceMember === true && recommit !== true && index === 0;
  const isCommitStep =
    sequenceMember === true && !isSequenceWrite && binding.target.capability.startsWith('state.');
  if (binding.target.awaitSequence !== undefined) {
    const saved = await settleAwaitedSequenceAsync(dispatch, index);
    if (dispatch.args.signal?.aborted) return {};
    if (!saved) {
      failUndispatchedInvocation(dispatch, binding.target.capability);
      return isCommitStep ? createCommitFailureStep(dispatch, index) : {};
    }
  }

  const context = createInvocationContext(dispatch);
  if (!matchesRuntimeBindingCondition(binding.when, context)) return { next: index + 1 };

  const invocation = { binding, context, dispatch, index, isCommitStep, isSequenceWrite };
  clearResultSlot(invocation);
  return executeClaimedAsync(invocation);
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
