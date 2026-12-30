import React from 'react';

import type { SearchSessions } from '../../types/federatedSearch.js';

import { createSearchSessions } from './createSearchSessions.js';

/***
 * Resolves the searches of the surrounding renderer, and otherwise owns them for the calling
 * component and scope, cancelling them when either ends.
 */
export function useSearchSessions(
  inherited: SearchSessions | undefined,
  scope?: string,
): SearchSessions {
  const owned = React.useMemo(() => ({ scope, sessions: createSearchSessions() }), [scope]);
  React.useEffect(() => () => owned.sessions.dispose(), [owned]);
  return inherited ?? owned.sessions;
}
