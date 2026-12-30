import type {
  BindingFederatedSearch,
  BindingSearchContinuation,
  BindingValue,
} from '@ankhorage/contracts';

import {
  matchesRuntimeBindingCondition,
  type RuntimeBindingResolutionContext,
} from '../../runtimeBindings.js';
import type { EventBindingStep, EventDispatch } from '../../types/eventDispatch.js';
import { createSearchPlanAsync } from '../federatedSearch/createSearchPlanAsync.js';

/***
 * Commits or continues a federated search. A search owns its own lifecycle in its result slot, so it
 * neither occupies the single-flight event operation nor is rejected by it.
 */
export async function dispatchSearchBindingAsync(
  dispatch: EventDispatch,
  index: number,
  target: BindingFederatedSearch | BindingSearchContinuation,
): Promise<EventBindingStep> {
  const { args, diagnostics, resultSlots } = dispatch;
  const context: RuntimeBindingResolutionContext = {
    context: args.context,
    event: args.event,
    executeCapability: args.executeCapability,
    resultSlots,
    stateAdapter: args.stateAdapter,
  };
  if (!matchesRuntimeBindingCondition(dispatch.bindings.at(index)?.when, context))
    return { next: index + 1 };
  if (args.signal?.aborted) return {};
  if (args.searchSessions === undefined) {
    diagnostics.push({
      code: 'missing-adapter',
      message: 'Federated search requires the search sessions of a renderer or action registry.',
      severity: 'error',
    });
    return { next: index + 1 };
  }

  const slot = 'continueSearch' in target ? target.continueSearch : target.result;
  const port = {
    apis: args.apis,
    diagnostics,
    event: args.event,
    executeCapability: args.executeCapability,
    node: args.node,
    write: (value: BindingValue) => {
      Object.assign(resultSlots, { [slot]: value });
      args.writeResultSlot?.(slot, value);
    },
  };
  if ('continueSearch' in target) await args.searchSessions.continueAsync(slot, port);
  else {
    const { plan, query } = await createSearchPlanAsync(target, context, diagnostics);
    await args.searchSessions.searchAsync({ plan, port, query, slot });
  }
  return { next: index + 1 };
}
