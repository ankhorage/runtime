import type { BindingEventCollectionInvocation } from '@ankhorage/contracts';

import type { EventBinding } from '../../types/eventDispatch.js';

/*** Identifies the published aggregate collection-write event target. */
export function isCollectionInvocation(
  target: EventBinding['target'],
): target is BindingEventCollectionInvocation {
  return 'source' in target;
}
