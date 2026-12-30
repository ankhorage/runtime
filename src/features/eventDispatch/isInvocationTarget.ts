import type { BindingInvocation } from '@ankhorage/contracts';

import type { EventBinding } from '../../types/eventDispatch.js';

/*** Identifies a single capability invocation, the only target that can join a write sequence. */
export function isInvocationTarget(target: EventBinding['target']): target is BindingInvocation {
  return 'capability' in target;
}
