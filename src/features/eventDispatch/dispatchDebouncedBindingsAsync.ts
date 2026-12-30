import type { EventBindingStep, EventDispatch } from '../../types/eventDispatch.js';

import { createSliceDispatchArgs } from './createSliceDispatchArgs.js';
import { isCollectionInvocation } from './isCollectionInvocation.js';
import { isDebouncedInvocation } from './isDebouncedInvocation.js';

/*** Schedules this binding and all following ones as one cancellable trailing debounce. */
export async function dispatchDebouncedBindingsAsync(
  dispatch: EventDispatch,
  index: number,
): Promise<EventBindingStep> {
  const { args, bindings, diagnostics, eventName, resultSlots } = dispatch;
  const scheduled = await args.invocationSchedulingContext?.scheduleAsync({
    delayMs: getDebounceDelay(bindings.at(index)?.target),
    identity: `${args.node.id}:${eventName}:${index}`,
    runAsync: async (signal) => {
      const remaining = bindings.slice(index).map(({ target, when }) => ({
        target:
          !isCollectionInvocation(target) &&
          !('continueSearch' in target) &&
          isDebouncedInvocation(target)
            ? { ...target, schedule: undefined }
            : target,
        when,
      }));
      const run = await dispatch.dispatchAsync({
        ...createSliceDispatchArgs(dispatch, remaining, index),
        resultSlots,
        signal,
      });
      return run.diagnostics;
    },
  });
  diagnostics.push(...(scheduled ?? []));
  return {};
}

/*** Reads the delay only from an ordinary debounced invocation. */
function getDebounceDelay(target: EventDispatch['bindings'][number]['target'] | undefined): number {
  return target === undefined || isCollectionInvocation(target) || 'continueSearch' in target
    ? 0
    : (target.schedule?.delayMs ?? 0);
}
