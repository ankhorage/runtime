import React, { createContext, use } from 'react';

import type {
  ApiDefinitionRegistry,
  BindingValue,
  ComponentDataBindingRegistry,
  DataSourceDiagnostic,
  DbAdapter,
  DbRealtimeAdapter,
  MediaAssetRegistry,
  StateAdapter,
  UiComponentMetaRegistry,
  UiNode,
} from '@ankhorage/contracts';
import type { RuntimeNodePropsResolver } from '@ankhorage/contracts/runtime';

import type { ComponentRegistry } from './registry.js';
import type { RuntimeEventCapabilityResolver } from './runtimeActionRegistry.js';
import type {
  RuntimeBindingResultCache,
  RuntimeBindingResultLifecycle,
  RuntimeBindingResultWriter,
  RuntimeCapabilityExecutor,
} from './runtimeBindings.js';
import type {
  RuntimeEventOperationLifecycle,
  RuntimeEventOperationState,
} from './runtimeEventOperationLifecycle.js';
import type { RuntimeMediaAssetResolver } from './runtimeMedia.js';
import type { SearchSessions } from './types/federatedSearch.js';
import type { RuntimeOperationInvalidationSource } from './types/operationInvalidation.js';
import type { RuntimeFlowPort } from './types/runtimeFlow.js';
import type { WriteSequences } from './types/writeSequences.js';

export type {
  RuntimeNodePropsResolver,
  RuntimeResolveNodePropsArgs,
} from '@ankhorage/contracts/runtime';

export interface RuntimeRendererWrapArgs {
  isRoot: boolean;
  node: UiNode;
  rendered: React.ReactNode;
}

export interface RuntimeRendererConfig {
  /*** Declared API operations whose `validationError` codes event feedback may expose. */
  apis?: ApiDefinitionRegistry;
  bindingContext?: Record<string, unknown>;
  capabilityValues?: Readonly<Record<string, BindingValue | undefined>>;
  /*** Published component metadata; its declared slots decide which authored UI slots render. */
  componentMeta?: UiComponentMetaRegistry;
  dataBindings?: ComponentDataBindingRegistry;
  dbAdapter?: DbAdapter;
  dbRealtimeAdapter?: DbRealtimeAdapter;
  disableActions?: boolean;
  eventOperationLifecycle?: RuntimeEventOperationLifecycle;
  eventOperationState?: RuntimeEventOperationState;
  /*** Executes side-effecting capabilities in the trusted application host.
   *
   * API capabilities are never created from manifest configuration by RuntimeScreen. A host that
   * resolves credentials must compose its server-side resolver and transport here; browser hosts
   * must not provide credential resolution.
   *
   * @security runtimeHostApiExecution.test.tsx#requires an injected host executor before a credentialed manifest API can populate client props or result slots
   */
  executeCapability?: RuntimeCapabilityExecutor;
  flowPort?: RuntimeFlowPort;
  mediaAssets?: MediaAssetRegistry;
  /*** Lets the trusted host make a mounted `RuntimeScreen` re-read its affected loaders.
   *
   * Invalidations carry capability identifiers only, so results are still read through
   * `executeCapability`. The host scopes the source to its caller and keeps its identity stable.
   * A host that also supplies `writeResultSlot` owns replacement of the slots it writes.
   */
  operationInvalidationSource?: RuntimeOperationInvalidationSource;
  registry?: ComponentRegistry;
  resolveEventCapability?: RuntimeEventCapabilityResolver;
  resolveMediaAsset?: RuntimeMediaAssetResolver;
  resolveNodeProps?: RuntimeNodePropsResolver;
  resultLifecycle?: RuntimeBindingResultLifecycle;
  resultSlots?: RuntimeBindingResultCache;
  /*** Federated searches of the root renderer or screen that owns the result slots. */
  searchSessions?: SearchSessions;
  stateAdapter?: StateAdapter;
  writeResultSlot?: RuntimeBindingResultWriter;
  /*** Write sequences of the application instance, supplied by its provider or root renderer. */
  writeSequences?: WriteSequences;
  onDiagnostics?: (diagnostics: readonly DataSourceDiagnostic[]) => void;
  wrapNode?: (args: RuntimeRendererWrapArgs) => React.ReactNode;
}

const EMPTY_RUNTIME_RENDERER_CONFIG: RuntimeRendererConfig = {};

const RuntimeRendererConfigContext = createContext<RuntimeRendererConfig>(
  EMPTY_RUNTIME_RENDERER_CONFIG,
);

export function composeRuntimeRendererWrapNode(
  innerWrapNode?: RuntimeRendererConfig['wrapNode'],
  outerWrapNode?: RuntimeRendererConfig['wrapNode'],
): RuntimeRendererConfig['wrapNode'] {
  if (!innerWrapNode) {
    return outerWrapNode;
  }

  if (!outerWrapNode) {
    return innerWrapNode;
  }

  return (args) => outerWrapNode({ ...args, rendered: innerWrapNode(args) });
}

export function composeRuntimeNodePropsResolver(
  localResolver?: RuntimeRendererConfig['resolveNodeProps'],
  inheritedResolver?: RuntimeRendererConfig['resolveNodeProps'],
): RuntimeRendererConfig['resolveNodeProps'] {
  if (!localResolver) {
    return inheritedResolver;
  }

  if (!inheritedResolver) {
    return localResolver;
  }

  return (args) => {
    const inheritedProps = inheritedResolver(args);
    return localResolver({ ...args, props: inheritedProps });
  };
}

export function mergeRuntimeRendererConfig(
  localConfig: RuntimeRendererConfig | undefined,
  inheritedConfig: RuntimeRendererConfig | undefined,
): RuntimeRendererConfig {
  if (!localConfig && !inheritedConfig) {
    return EMPTY_RUNTIME_RENDERER_CONFIG;
  }

  const bindingContext = mergeRecordConfig(
    inheritedConfig?.bindingContext,
    localConfig?.bindingContext,
  );
  const capabilityValues = mergeRecordConfig(
    inheritedConfig?.capabilityValues,
    localConfig?.capabilityValues,
  );
  const resultSlots = mergeRecordConfig(inheritedConfig?.resultSlots, localConfig?.resultSlots);

  return {
    apis: localConfig?.apis ?? inheritedConfig?.apis,
    disableActions:
      localConfig?.disableActions === true || inheritedConfig?.disableActions === true,
    registry: localConfig?.registry ?? inheritedConfig?.registry,
    componentMeta: localConfig?.componentMeta ?? inheritedConfig?.componentMeta,
    wrapNode: composeRuntimeRendererWrapNode(localConfig?.wrapNode, inheritedConfig?.wrapNode),
    resolveNodeProps: composeRuntimeNodePropsResolver(
      localConfig?.resolveNodeProps,
      inheritedConfig?.resolveNodeProps,
    ),
    resolveMediaAsset: localConfig?.resolveMediaAsset ?? inheritedConfig?.resolveMediaAsset,
    mediaAssets: localConfig?.mediaAssets ?? inheritedConfig?.mediaAssets,
    dbAdapter: localConfig?.dbAdapter ?? inheritedConfig?.dbAdapter,
    dbRealtimeAdapter: localConfig?.dbRealtimeAdapter ?? inheritedConfig?.dbRealtimeAdapter,
    stateAdapter: localConfig?.stateAdapter ?? inheritedConfig?.stateAdapter,
    bindingContext,
    capabilityValues,
    dataBindings: localConfig?.dataBindings ?? inheritedConfig?.dataBindings,
    resultSlots,
    resultLifecycle: localConfig?.resultLifecycle ?? inheritedConfig?.resultLifecycle,
    writeResultSlot: localConfig?.writeResultSlot ?? inheritedConfig?.writeResultSlot,
    writeSequences: localConfig?.writeSequences ?? inheritedConfig?.writeSequences,
    searchSessions: localConfig?.searchSessions ?? inheritedConfig?.searchSessions,
    ...mergeHostPortConfig(localConfig, inheritedConfig),
    onDiagnostics: localConfig?.onDiagnostics ?? inheritedConfig?.onDiagnostics,
    eventOperationLifecycle:
      localConfig?.eventOperationLifecycle ?? inheritedConfig?.eventOperationLifecycle,
    eventOperationState: localConfig?.eventOperationState ?? inheritedConfig?.eventOperationState,
  };
}

export function RuntimeRendererConfigProvider(props: {
  children: React.ReactNode;
  value: RuntimeRendererConfig;
  replace?: boolean;
}) {
  const { value, children, replace = false } = props;
  const inheritedConfig = use(RuntimeRendererConfigContext);
  const mergedConfig = replace ? value : mergeRuntimeRendererConfig(value, inheritedConfig);

  return (
    <RuntimeRendererConfigContext value={mergedConfig}>{children}</RuntimeRendererConfigContext>
  );
}

export function useRuntimeRendererConfig(): RuntimeRendererConfig {
  return use(RuntimeRendererConfigContext);
}

/*** Selects the trusted host ports, preferring the local provider over the inherited one. */
function mergeHostPortConfig(
  localConfig: RuntimeRendererConfig | undefined,
  inheritedConfig: RuntimeRendererConfig | undefined,
): Pick<
  RuntimeRendererConfig,
  'executeCapability' | 'flowPort' | 'operationInvalidationSource' | 'resolveEventCapability'
> {
  return {
    executeCapability: localConfig?.executeCapability ?? inheritedConfig?.executeCapability,
    flowPort: localConfig?.flowPort ?? inheritedConfig?.flowPort,
    operationInvalidationSource:
      localConfig?.operationInvalidationSource ?? inheritedConfig?.operationInvalidationSource,
    resolveEventCapability:
      localConfig?.resolveEventCapability ?? inheritedConfig?.resolveEventCapability,
  };
}

function mergeRecordConfig<TValue>(
  inherited: Readonly<Record<string, TValue>> | undefined,
  local: Readonly<Record<string, TValue>> | undefined,
): Record<string, TValue> | undefined {
  if (!inherited && !local) return undefined;

  return {
    ...(inherited ?? {}),
    ...(local ?? {}),
  };
}
