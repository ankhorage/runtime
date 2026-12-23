import React from 'react';

import {
  type RuntimeEventPropWrapArgs,
  wrapRuntimeEventProps,
} from '../../runtimeActionRegistry.js';

import { createRuntimeEventCallbackStore } from './createRuntimeEventCallbackStore.js';

/***
 * Wraps bound component callbacks like `wrapRuntimeEventProps`, but keeps each callback identity
 * stable while the same component stays mounted for the same node. A stable callback delegates to
 * the latest committed handler, so removed bindings and disabled actions stop dispatching.
 */
export function useRuntimeEventProps(
  args: RuntimeEventPropWrapArgs & { readonly component: unknown },
): Record<string, unknown> {
  const { component, ...wrapArgs } = args;
  const { id, type } = wrapArgs.node;
  const owner = React.useMemo(
    () => ({ component, id, store: createRuntimeEventCallbackStore(), type }),
    [component, id, type],
  );
  const wrapped = wrapRuntimeEventProps(wrapArgs);
  const originals = new Map(Object.entries(wrapArgs.props));
  const bound = Object.entries(wrapped)
    .filter(([propName, value]) => value !== originals.get(propName))
    .map(([propName, value]) => [propName, owner.store.bind(propName, value)] as const);

  // Insertion effects run before any child effect can invoke a callback from this commit.
  React.useInsertionEffect(() => {
    owner.store.commit(wrapped);
  });

  return { ...wrapped, ...Object.fromEntries(bound) };
}
