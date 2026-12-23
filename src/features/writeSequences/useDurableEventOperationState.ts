import React from 'react';

import type { RuntimeEventOperationState } from '../../runtimeEventOperationLifecycle.js';
import type { WriteSequences } from '../../types/writeSequences.js';

/***
 * Resolves the bindable event operation of a root renderer. Saving and an unresolved save failure
 * outrank foreground results, so later editor input cannot report unsaved changes as successful.
 */
export function useDurableEventOperationState({
  foregroundState,
  onSaved,
  writeSequences,
}: DurableEventOperationStateArgs): RuntimeEventOperationState {
  const saveState = React.useSyncExternalStore(
    writeSequences.subscribe,
    writeSequences.getState,
    writeSequences.getState,
  );
  React.useEffect(
    () =>
      writeSequences.subscribe(() => {
        const state = writeSequences.getState();
        if (state.status === 'success') onSaved(state);
      }),
    [onSaved, writeSequences],
  );

  if (saveState.status === 'loading') return saveState;
  return saveState.status === 'error' && !foregroundState.loading ? saveState : foregroundState;
}

interface DurableEventOperationStateArgs {
  readonly foregroundState: RuntimeEventOperationState;
  readonly writeSequences: WriteSequences;
  readonly onSaved: (state: RuntimeEventOperationState) => void;
}
