import React, { createContext, use } from 'react';

import type { AppManifest, StateAdapter } from '@ankhorage/contracts';

import { createWriteSequences } from './features/writeSequences/createWriteSequences.js';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter.js';
import type { WriteSequences } from './types/writeSequences.js';

export interface ManifestContextValue {
  manifest: AppManifest;
  activeScreenId?: string;
  stateAdapter?: StateAdapter;
  onScreenChange?: (screenId: string) => void;
}

export const ManifestContext = createContext<
  (ManifestContextValue & { readonly writeSequences?: WriteSequences }) | null
>(null);

/*** Owns the state adapter and write sequences shared by every screen of one application tree. */
export function ManifestProvider(props: ManifestContextValue & { children: React.ReactNode }) {
  const {
    manifest,
    activeScreenId,
    onScreenChange,
    stateAdapter: injectedStateAdapter,
    children,
  } = props;
  const fallbackStateAdapter = React.useMemo(
    () => (manifest.state?.provider === 'legend' ? createRuntimeMemoryStateAdapter() : undefined),
    [manifest.state?.provider],
  );
  const stateAdapter = injectedStateAdapter ?? fallbackStateAdapter;
  const [writeSequences] = React.useState(createWriteSequences);

  return (
    <ManifestContext
      value={{ manifest, activeScreenId, onScreenChange, stateAdapter, writeSequences }}
    >
      {children}
    </ManifestContext>
  );
}

/*** Returns the active application manifest from the owning Runtime provider. */
export function useManifest() {
  const context = use(ManifestContext);
  if (!context) {
    throw new Error('useManifest must be used within a ManifestProvider');
  }
  return context.manifest;
}

/*** Returns the active manifest scope, including its application-lifetime state adapter. */
export function useManifestContext() {
  const context = use(ManifestContext);
  if (!context) {
    throw new Error('useManifestContext must be used within a ManifestProvider');
  }
  return context;
}

/*** Reads an enclosing manifest scope without requiring hosts to provide one. */
export function useOptionalManifestContext() {
  return use(ManifestContext);
}
