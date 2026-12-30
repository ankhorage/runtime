import React from 'react';

import type { AppManifest, ScreenSpec, StateAdapter } from '@ankhorage/contracts';

import { resolveManifestApis } from './features/apiCapabilities/resolveManifestApis.js';
import { useSearchSessions } from './features/federatedSearch/useSearchSessions.js';
import { useWriteSequencesConfig } from './features/writeSequences/useWriteSequencesConfig.js';
import { useOptionalManifestContext } from './ManifestContext.js';
import type { ComponentRegistry } from './registry.js';
import { composeRuntimeCapabilityExecutor } from './runtimeCapabilityExecutor.js';
import { RuntimeRenderer } from './RuntimeRenderer.js';
import {
  type RuntimeRendererConfig,
  RuntimeRendererConfigProvider,
  useRuntimeRendererConfig,
} from './RuntimeRendererConfig.js';
import { useRuntimeScreenOperationLoaders } from './runtimeScreenLoaders.js';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter.js';

export interface RuntimeScreenProps {
  readonly manifest: AppManifest;
  readonly screen: ScreenSpec;
  readonly registry?: ComponentRegistry;
  readonly stateAdapter?: StateAdapter;
}

export function RuntimeScreen(props: RuntimeScreenProps) {
  const { manifest, screen, registry, stateAdapter: injectedStateAdapter } = props;
  const runtimeConfig = useRuntimeRendererConfig();
  const manifestContext = useOptionalManifestContext();
  const fallbackStateAdapter = React.useMemo(
    () => (manifest.state?.provider === 'legend' ? createRuntimeMemoryStateAdapter() : undefined),
    [manifest.state?.provider],
  );
  const stateAdapter =
    injectedStateAdapter ?? manifestContext?.stateAdapter ?? fallbackStateAdapter;
  // Resolved above the keyed renderer, so writes and their status outlive screen reloads.
  const screenConfig = useWriteSequencesConfig(runtimeConfig, manifestContext?.writeSequences);
  const executeCapability = React.useMemo(
    () =>
      composeRuntimeCapabilityExecutor({
        capabilityExecutor: runtimeConfig.executeCapability,
        flowPort: runtimeConfig.flowPort,
        stateAdapter,
      }),
    [runtimeConfig.executeCapability, runtimeConfig.flowPort, stateAdapter],
  );
  const screenOperationLoaders = useRuntimeScreenOperationLoaders({
    bindingContext: runtimeConfig.bindingContext,
    capabilityValues: runtimeConfig.capabilityValues,
    executeCapability,
    invalidationSource: runtimeConfig.operationInvalidationSource,
    resultSlots: runtimeConfig.resultSlots,
    onDiagnostics: runtimeConfig.onDiagnostics,
    screen,
    stateAdapter,
  });
  const { writeResultSlot } = screenOperationLoaders;
  const rendererConfig = useScreenRendererConfig(screenConfig, manifest, screen, writeResultSlot);

  return (
    <RuntimeRendererConfigProvider replace value={rendererConfig}>
      <RuntimeRenderer
        isRoot
        dataBindings={manifest.dataBindings}
        executeCapability={executeCapability}
        key={`${screen.id}:${screenOperationLoaders.renderVersion}`}
        mediaAssets={manifest.media?.assets}
        node={screen.root}
        registry={registry}
        resultLifecycle={screenOperationLoaders.resultLifecycle}
        resultSlots={screenOperationLoaders.resultSlots}
        stateAdapter={stateAdapter}
      />
    </RuntimeRendererConfigProvider>
  );
}

/*** Adds the screen's APIs, its searches and, unless the host owns result slots, its slot writer. */
function useScreenRendererConfig(
  screenConfig: RuntimeRendererConfig,
  manifest: AppManifest,
  screen: ScreenSpec,
  screenWriteResultSlot: RuntimeRendererConfig['writeResultSlot'],
): RuntimeRendererConfig {
  const apis = resolveManifestApis(manifest);
  const searchSessions = useSearchSessions(screenConfig.searchSessions, screen.id);
  const writeResultSlot = screenConfig.writeResultSlot ?? screenWriteResultSlot;
  return React.useMemo(
    () => ({ ...screenConfig, apis, searchSessions, writeResultSlot }),
    [apis, screenConfig, searchSessions, writeResultSlot],
  );
}
