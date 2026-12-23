import type {
  EventBinding,
  EventDispatch,
  RuntimeEventBindingsDispatchArgs,
} from '../../types/eventDispatch.js';

/*** Narrows a dispatch to part of the current event's bindings for later execution. */
export function createSliceDispatchArgs(
  { args, eventName, identities }: EventDispatch,
  bindings: readonly EventBinding[],
  startIndex: number,
): RuntimeEventBindingsDispatchArgs {
  return {
    ...args,
    dataBindings: {
      [args.node.id]: {
        ...(args.dataBindings?.[args.node.id] ?? { componentId: args.node.id }),
        events: { [eventName]: bindings },
      },
    },
    invocationSchedulingContext: undefined,
    sequenceIdentities: identities.slice(startIndex, startIndex + bindings.length),
  };
}
