import React from 'react';

import type { RuntimeOperationInvalidationSource } from '../../types/operationInvalidation.js';

/*** Listens for invalidations that name at least one capability the mounted screen loads. */
export function useOperationInvalidationSubscription(args: {
  readonly capabilities: readonly string[];
  readonly source: RuntimeOperationInvalidationSource | undefined;
  readonly onInvalidated: () => void;
}): void {
  const { capabilities, onInvalidated, source } = args;

  React.useEffect(() => {
    if (source === undefined || capabilities.length === 0) return undefined;
    return source.subscribe((invalidation) => {
      if (invalidation.capabilities.some((capability) => capabilities.includes(capability)))
        onInvalidated();
    });
  }, [capabilities, onInvalidated, source]);
}
