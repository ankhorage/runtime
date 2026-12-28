import type { EventBindingStep, EventDispatch } from '../../types/eventDispatch.js';

import { createSliceDispatchArgs } from './createSliceDispatchArgs.js';
import { isCollectionInvocation } from './isCollectionInvocation.js';

/***
 * Ends a member whose state step could not store a write's outcome. The failed step and the state
 * steps directly following it stay outstanding; other dependent actions are dropped.
 */
export function createCommitFailureStep(dispatch: EventDispatch, index: number): EventBindingStep {
  const end = dispatch.bindings.findIndex(
    ({ target }, position) =>
      position > index &&
      (isCollectionInvocation(target) || !target.capability.startsWith('state.')),
  );
  const steps = dispatch.bindings.slice(index, end === -1 ? undefined : end);
  const args = {
    ...createSliceDispatchArgs(dispatch, steps, index),
    recommit: true,
    resultSlots: { ...dispatch.resultSlots },
  };
  return { recommitAsync: () => dispatch.dispatchAsync(args), status: 'failed' };
}
