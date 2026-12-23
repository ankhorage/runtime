import React from 'react';

import type { WriteSequences } from '../../types/writeSequences.js';

import { createWriteSequences } from './createWriteSequences.js';

/***
 * Resolves the write sequences of the surrounding application instance: its manifest provider, then
 * the inherited renderer configuration, and otherwise sequences owned by the calling component.
 */
export function useWriteSequences(
  provided: undefined | WriteSequences,
  inherited: undefined | WriteSequences,
): WriteSequences {
  const [owned] = React.useState(createWriteSequences);
  return provided ?? inherited ?? owned;
}
