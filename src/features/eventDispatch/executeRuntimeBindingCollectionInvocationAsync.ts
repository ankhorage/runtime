import { isSerializableValue } from '@ankhorage/contracts';
import type {
  BindingEventCollectionInvocation,
  BindingEventCollectionInvocationErrorDetail,
  BindingEventCollectionInvocationOutcome,
  BindingEventCollectionInvocationResult,
  BindingValue,
  DataSourceDiagnostic,
} from '@ankhorage/contracts';

import {
  resolveBindingInputMap,
  resolveRuntimeBindingExpression,
  type RuntimeBindingResolutionContext,
  type RuntimeCapabilityExecutionArgs,
  type RuntimeOperationFailureDetail,
} from '../../runtimeBindings.js';

interface CollectionInvocationExecution {
  readonly result: BindingEventCollectionInvocationResult;
  readonly failureDetail?: RuntimeOperationFailureDetail;
}

/*** Executes one collection write in authored order and retains only contract-safe item outcomes. */
export async function executeRuntimeBindingCollectionInvocationAsync(args: {
  readonly context: RuntimeBindingResolutionContext;
  readonly diagnostics: DataSourceDiagnostic[];
  readonly executionArgs: Pick<RuntimeCapabilityExecutionArgs, 'event' | 'node' | 'signal'>;
  readonly invocation: BindingEventCollectionInvocation;
  readonly resolveFailureCode: (diagnostics: readonly DataSourceDiagnostic[]) => string | undefined;
}): Promise<CollectionInvocationExecution> {
  const source = await resolveRuntimeBindingExpression(
    args.invocation.source,
    args.context,
    args.diagnostics,
  );
  if (source === undefined) return { result: createInvalidSourceResult('missing') };
  if (!Array.isArray(source)) return { result: createInvalidSourceResult('invalid') };
  if (source.length === 0) return { result: { outcomes: [], source: 'empty', status: 'empty' } };

  return executeCollectionItemsAsync(args, source);
}

/*** Runs each selected item once and records cancelled or lost responses without guessing success. */
async function executeCollectionItemsAsync(
  args: Parameters<typeof executeRuntimeBindingCollectionInvocationAsync>[0],
  items: readonly BindingValue[],
): Promise<CollectionInvocationExecution> {
  const outcomes: BindingEventCollectionInvocationOutcome[] = [];
  let firstFailureDetail: RuntimeOperationFailureDetail | undefined;

  for (const [index, item] of items.entries()) {
    if (args.executionArgs.signal?.aborted) {
      outcomes.push(...createUnattemptedOutcomes(items, index));
      break;
    }
    const outcome = await executeCollectionItemAsync(args, item, index);
    outcomes.push(outcome.outcome);
    firstFailureDetail ??= outcome.failureDetail;
    if (outcome.stop) {
      outcomes.push(...createUnattemptedOutcomes(items, index + 1));
      break;
    }
  }

  return { failureDetail: firstFailureDetail, result: createResolvedResult(outcomes) };
}

/*** Executes one item through the ordinary capability boundary with an item-relative binding context. */
async function executeCollectionItemAsync(
  args: Parameters<typeof executeRuntimeBindingCollectionInvocationAsync>[0],
  item: BindingValue,
  index: number,
): Promise<{
  readonly outcome: BindingEventCollectionInvocationOutcome;
  readonly stop: boolean;
  readonly failureDetail?: RuntimeOperationFailureDetail;
}> {
  if (args.context.executeCapability === undefined)
    return createMissingExecutorOutcome(args, item, index);

  try {
    const input = await resolveBindingInputMap(
      args.invocation.item.input,
      {
        ...args.context,
        capabilityValues: collectionItemCapabilityValues(args.context, item, index),
      },
      args.diagnostics,
    );
    if (args.executionArgs.signal?.aborted)
      return { outcome: { index, item, status: 'unattempted' }, stop: true };

    const result = await args.context.executeCapability({
      capability: args.invocation.item.capability,
      input,
      ...args.executionArgs,
    });
    args.diagnostics.push(...(result.diagnostics ?? []));
    if (args.executionArgs.signal?.aborted)
      return { outcome: { index, item, status: 'unknown' }, stop: true };
    if (result.ok)
      return { outcome: { index, item, result: result.data, status: 'success' }, stop: false };

    const error = createErrorDetail(
      args.resolveFailureCode(result.diagnostics),
      result.failureDetail,
    );
    return {
      outcome:
        error === undefined
          ? { index, item, status: 'error' }
          : { error, index, item, status: 'error' },
      stop: false,
      failureDetail: result.failureDetail,
    };
  } catch {
    return { outcome: { index, item, status: 'unknown' }, stop: true };
  }
}

function collectionItemCapabilityValues(
  context: RuntimeBindingResolutionContext,
  item: BindingValue,
  index: number,
): RuntimeBindingResolutionContext['capabilityValues'] {
  return {
    ...context.capabilityValues,
    'runtime.repeat.index': index,
    'runtime.repeat.item': item,
  };
}

/*** Reports the known local failure when the Runtime has no capability execution boundary. */
function createMissingExecutorOutcome(
  args: Parameters<typeof executeRuntimeBindingCollectionInvocationAsync>[0],
  item: BindingValue,
  index: number,
): { readonly outcome: BindingEventCollectionInvocationOutcome; readonly stop: boolean } {
  args.diagnostics.push({
    code: 'adapter-error',
    message: `Capability '${args.invocation.item.capability}' could not be completed. Please try again.`,
    severity: 'error',
  });
  return { outcome: { index, item, status: 'error' }, stop: false };
}

/*** Projects only the declared public code and detail values into an item failure result. */
function createErrorDetail(
  code: string | undefined,
  details: RuntimeOperationFailureDetail | undefined,
): BindingEventCollectionInvocationErrorDetail | undefined {
  const serializableDetails =
    details !== undefined && isSerializableValue(details) ? details : undefined;
  return code === undefined && serializableDetails === undefined
    ? undefined
    : {
        ...(code === undefined ? {} : { code }),
        ...(serializableDetails === undefined ? {} : { details: serializableDetails }),
      };
}

/*** Marks the undispatched tail after cancellation or an outcome whose completion cannot be known. */
function createUnattemptedOutcomes(
  items: readonly BindingValue[],
  start: number,
): readonly BindingEventCollectionInvocationOutcome[] {
  return items
    .slice(start)
    .map((item, offset) => ({ index: start + offset, item, status: 'unattempted' }));
}

/*** Builds the declared invalid or missing-source aggregate without invoking an item capability. */
function createInvalidSourceResult(
  source: 'invalid' | 'missing',
): BindingEventCollectionInvocationResult {
  return { outcomes: [], source, status: 'error' };
}

/*** Classifies an ordered resolved collection without turning partial or unknown work into success. */
function createResolvedResult(
  outcomes: readonly BindingEventCollectionInvocationOutcome[],
): BindingEventCollectionInvocationResult {
  const successful = outcomes.filter(isSuccessfulOutcome);
  if (successful.length === outcomes.length)
    return { outcomes: successful, source: 'resolved', status: 'success' };
  if (successful.length === 0)
    return {
      outcomes: outcomes.filter(
        (
          outcome,
        ): outcome is Exclude<BindingEventCollectionInvocationOutcome, { status: 'success' }> =>
          outcome.status !== 'success',
      ),
      source: 'resolved',
      status: 'error',
    };
  return { outcomes, source: 'resolved', status: 'partial' };
}

/*** Narrows one aggregate outcome to the confirmed-success branch. */
function isSuccessfulOutcome(
  outcome: BindingEventCollectionInvocationOutcome,
): outcome is Extract<BindingEventCollectionInvocationOutcome, { status: 'success' }> {
  return outcome.status === 'success';
}
