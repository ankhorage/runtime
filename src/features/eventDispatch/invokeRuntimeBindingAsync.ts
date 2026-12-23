import type { BindingValue } from '@ankhorage/contracts';

import {
  executeRuntimeBindingInvocation,
  matchesRuntimeBindingCondition,
  type RuntimeBindingResolutionContext,
} from '../../runtimeBindings.js';
import type { EventBinding, EventBindingStep, EventDispatch } from '../../types/eventDispatch.js';
import { writeSequences } from '../writeSequences/writeSequences.js';

import { createBindingOperation } from './createBindingOperation.js';
import { createUndispatchedDiagnostic } from './createUndispatchedDiagnostic.js';

interface Invocation {
  readonly binding: EventBinding;
  readonly context: RuntimeBindingResolutionContext;
  readonly dispatch: EventDispatch;
  readonly index: number;
  readonly isSequenceWrite: boolean;
}

/*** Executes one binding now, after any write sequence it depends on has been saved. */
export async function invokeRuntimeBindingAsync(
  dispatch: EventDispatch,
  index: number,
): Promise<EventBindingStep> {
  const binding = dispatch.bindings.at(index);
  if (binding === undefined) return {};
  const context = createInvocationContext(dispatch);
  if (!matchesRuntimeBindingCondition(binding.when, context)) return { next: index + 1 };

  const isSequenceWrite = dispatch.args.sequenceMember === true && index === 0;
  const invocation = { binding, context, dispatch, index, isSequenceWrite };
  if (binding.target.awaitSequence === undefined) clearResultSlot(invocation);
  return executeClaimedAsync(invocation);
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
  const { binding, dispatch, isSequenceWrite } = invocation;
  const { signal } = dispatch.args;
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
    const succeeded = await executeAfterSequenceAsync(invocation);
    if (signal?.aborted) {
      cancel();
      return {};
    }
    operation.settle(succeeded === true);
    return createStep(invocation, succeeded);
  } catch {
    if (signal?.aborted) {
      cancel();
      return {};
    }
    dispatch.diagnostics.push({
      code: 'adapter-error',
      message: `Capability '${capability}' could not be completed. Please try again.`,
      severity: 'error',
    });
    operation.settle(false);
    return isSequenceWrite ? { status: 'failed' } : {};
  } finally {
    signal?.removeEventListener('abort', cancel);
  }
}

/***
 * Executes the invocation and returns whether it succeeded. `undefined` means it was withheld and
 * the remaining actions of the event must not run.
 */
async function executeAfterSequenceAsync(invocation: Invocation): Promise<boolean | undefined> {
  const { binding, context, dispatch, index } = invocation;
  const { args, diagnostics, identities, resultSlots } = dispatch;

  if (binding.target.awaitSequence !== undefined) {
    const identity = identities.at(index)?.awaited;
    const settlement =
      identity === undefined ? undefined : await writeSequences.settleAsync(identity);
    if (args.signal?.aborted) return false;
    if (settlement?.succeeded !== true) {
      diagnostics.push(createUndispatchedDiagnostic(binding.target.capability));
      return undefined;
    }
    Object.assign(resultSlots, settlement.resultSlots);
    clearResultSlot(invocation);
  }

  const result = await executeRuntimeBindingInvocation(
    binding.target,
    context,
    { event: args.event, node: args.node, signal: args.signal },
    diagnostics,
  );
  return result?.ok === true;
}

/*** A failed sequence write or a withheld invocation blocks the dependent actions. */
function createStep(
  { index, isSequenceWrite }: Invocation,
  succeeded: boolean | undefined,
): EventBindingStep {
  if (succeeded === undefined) return {};
  if (!isSequenceWrite) return { next: index + 1 };
  return succeeded ? { next: index + 1, status: 'succeeded' } : { status: 'failed' };
}
