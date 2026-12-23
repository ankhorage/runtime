import React from 'react';

import type { RuntimeRendererConfig } from '../../RuntimeRendererConfig.js';
import type { WriteSequences } from '../../types/writeSequences.js';

import { useWriteSequences } from './useWriteSequences.js';

/*** Adds the application's write sequences to the configuration a screen hands to its renderer. */
export function useWriteSequencesConfig(
  config: RuntimeRendererConfig,
  provided: undefined | WriteSequences,
): RuntimeRendererConfig {
  const writeSequences = useWriteSequences(provided, config.writeSequences);
  return React.useMemo(() => ({ ...config, writeSequences }), [config, writeSequences]);
}
