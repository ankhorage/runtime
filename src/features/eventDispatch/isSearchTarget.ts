import type { BindingFederatedSearch, BindingSearchContinuation } from '@ankhorage/contracts';

import type { EventBinding } from '../../types/eventDispatch.js';

/*** Identifies a federated search or the request for its next page. */
export function isSearchTarget(
  target: EventBinding['target'],
): target is BindingFederatedSearch | BindingSearchContinuation {
  return 'rules' in target || 'continueSearch' in target;
}
