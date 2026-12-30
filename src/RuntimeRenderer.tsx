import { StyleSheet, Text, View } from '#runtime-renderer-platform';
import React from 'react';

import type {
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

import { resolveManifestApis } from './features/apiCapabilities/resolveManifestApis.js';
import { useRuntimeEventProps } from './features/componentEvents/useRuntimeEventProps.js';
import { useSearchSessions } from './features/federatedSearch/useSearchSessions.js';
import { useDurableEventOperationState } from './features/writeSequences/useDurableEventOperationState.js';
import { useWriteSequences } from './features/writeSequences/useWriteSequences.js';
import { useOptionalManifestContext } from './ManifestContext.js';
import type { ComponentRegistry } from './registry.js';
import {
  getUnknownComponentDiagnostic,
  resolveRenderedChildren,
  resolveRuntimeRegistry,
} from './rendering.js';
import { resolveRuntimeSlotProps } from './resolveRuntimeSlotProps.js';
import type {
  RuntimeComponentEventDispatchArgs,
  RuntimeEventCapabilityResolver,
} from './runtimeActionRegistry.js';
import type {
  RuntimeBindingResultCache,
  RuntimeBindingResultLifecycle,
  RuntimeCapabilityExecutor,
} from './runtimeBindings.js';
import { dispatchRuntimeComponentEventWithReporting } from './runtimeEventExecution.js';
import {
  createRuntimeEventOperationBindingContext,
  createRuntimeEventOperationLifecycle,
  IDLE_RUNTIME_EVENT_OPERATION_STATE,
} from './runtimeEventOperationLifecycle.js';
import { createRuntimeInvocationSchedulingContext } from './runtimeInvocationScheduling.js';
import type { RuntimeMediaAssetResolver } from './runtimeMedia.js';
import {
  RuntimeMediaResolutionCacheProvider,
  useRuntimeMediaResolutionCache,
} from './runtimeMediaCache.js';
import { resolveRuntimeNodeProps } from './runtimeNodeProps.js';
import {
  mergeRuntimeRendererConfig,
  RuntimeRendererConfigProvider,
  type RuntimeRendererWrapArgs,
  useRuntimeRendererConfig,
} from './RuntimeRendererConfig.js';
import {
  createRuntimeRepeatBindingContext,
  resolveRuntimeRepeatItemKey,
  resolveRuntimeRepeatItemsAsync,
  resolveRuntimeRepeatItemsSync,
} from './runtimeRepeat.js';
import { createRepeatDiagnosticsKey } from './runtimeRepeatDiagnostics.js';
import { shouldRenderRuntimeRepeatEmptyState } from './runtimeRepeatEmptyState.js';
import { useRuntimeMediaProps } from './useRuntimeMediaProps.js';
import { useRuntimeStateBindings } from './useRuntimeStateBindings.js';

export interface RuntimeRendererProps {
  node: UiNode;
  bindingContext?: Record<string, unknown>;
  capabilityValues?: Readonly<Record<string, BindingValue | undefined>>;
  componentMeta?: UiComponentMetaRegistry;
  dataBindings?: ComponentDataBindingRegistry;
  dbAdapter?: DbAdapter;
  dbRealtimeAdapter?: DbRealtimeAdapter;
  disableActions?: boolean;
  executeCapability?: RuntimeCapabilityExecutor;
  isRoot?: boolean;
  mediaAssets?: MediaAssetRegistry;
  registry?: ComponentRegistry;
  resolveEventCapability?: RuntimeEventCapabilityResolver;
  resolveMediaAsset?: RuntimeMediaAssetResolver;
  resultLifecycle?: RuntimeBindingResultLifecycle;
  resultSlots?: RuntimeBindingResultCache;
  stateAdapter?: StateAdapter;
  onDiagnostics?: (diagnostics: readonly DataSourceDiagnostic[]) => void;
  wrapNode?: (args: RuntimeRendererWrapArgs) => React.ReactNode;
}

export function RuntimeRenderer(props: RuntimeRendererProps) {
  const {
    node,
    isRoot = false,
    registry,
    disableActions = false,
    wrapNode,
    dbAdapter,
    dbRealtimeAdapter,
    stateAdapter,
    bindingContext,
    capabilityValues,
    componentMeta,
    dataBindings,
    mediaAssets,
    resolveMediaAsset,
    resultSlots,
    resultLifecycle,
    executeCapability,
    resolveEventCapability,
    onDiagnostics,
  } = props;
  const inheritedConfig = useRuntimeRendererConfig();
  const invocationSchedulingContext = React.useMemo(
    () => createRuntimeInvocationSchedulingContext(),
    [],
  );
  React.useEffect(() => () => invocationSchedulingContext.dispose(), [invocationSchedulingContext]);
  const [rootEventOperationState, setRootEventOperationState] = React.useState(
    IDLE_RUNTIME_EVENT_OPERATION_STATE,
  );
  const rootEventOperationLifecycle = React.useMemo(
    () => createRuntimeEventOperationLifecycle(setRootEventOperationState),
    [],
  );
  const manifestContext = useOptionalManifestContext();
  const writeSequences = useWriteSequences(
    manifestContext?.writeSequences,
    inheritedConfig.writeSequences,
  );
  const searchSessions = useSearchSessions(inheritedConfig.searchSessions);
  const durableEventOperationState = useDurableEventOperationState({
    foregroundState: rootEventOperationState,
    onSaved: setRootEventOperationState,
    writeSequences,
  });
  const eventOperationState = isRoot
    ? durableEventOperationState
    : inheritedConfig.eventOperationState;
  const rootBindingContext = React.useMemo(
    () =>
      mergeRuntimeRendererConfig(
        { bindingContext },
        { bindingContext: inheritedConfig.bindingContext },
      ).bindingContext,
    [bindingContext, inheritedConfig.bindingContext],
  );
  const effectiveBindingContext = React.useMemo(
    () =>
      isRoot && eventOperationState !== undefined
        ? createRuntimeEventOperationBindingContext(rootBindingContext, eventOperationState)
        : bindingContext,
    [bindingContext, eventOperationState, isRoot, rootBindingContext],
  );
  const mediaResolutionCache = useRuntimeMediaResolutionCache();
  const inheritedResultSlots = inheritedConfig.resultSlots;
  const [localResultSlots, setLocalResultSlots] = React.useState<RuntimeBindingResultCache>({});
  const writeLocalResultSlot = React.useCallback((key: string, value: BindingValue | undefined) => {
    setLocalResultSlots((currentResults) => ({
      ...currentResults,
      [key]: value,
    }));
  }, []);
  const effectiveResultSlots = React.useMemo(
    () => ({
      ...(inheritedResultSlots ?? {}),
      ...(resultSlots ?? {}),
      ...localResultSlots,
    }),
    [inheritedResultSlots, localResultSlots, resultSlots],
  );
  const apis = inheritedConfig.apis ?? resolveManifestApis(manifestContext?.manifest);
  const explicitConfig = React.useMemo(
    () => ({
      apis,
      bindingContext: effectiveBindingContext,
      capabilityValues,
      componentMeta,
      dataBindings,
      dbAdapter,
      dbRealtimeAdapter,
      disableActions,
      executeCapability,
      resolveEventCapability,
      mediaAssets,
      resultSlots: effectiveResultSlots,
      resultLifecycle: resultLifecycle ?? inheritedConfig.resultLifecycle,
      onDiagnostics,
      registry,
      resolveMediaAsset,
      stateAdapter,
      wrapNode,
      writeResultSlot: inheritedConfig.writeResultSlot ?? writeLocalResultSlot,
      writeSequences,
      searchSessions,
      eventOperationLifecycle: isRoot
        ? rootEventOperationLifecycle
        : inheritedConfig.eventOperationLifecycle,
      eventOperationState,
    }),
    [
      apis,
      effectiveBindingContext,
      capabilityValues,
      componentMeta,
      dataBindings,
      dbAdapter,
      dbRealtimeAdapter,
      disableActions,
      executeCapability,
      resolveEventCapability,
      effectiveResultSlots,
      inheritedConfig.resultLifecycle,
      resultLifecycle,
      inheritedConfig.writeResultSlot,
      inheritedConfig.eventOperationLifecycle,
      isRoot,
      mediaAssets,
      onDiagnostics,
      registry,
      resolveMediaAsset,
      stateAdapter,
      wrapNode,
      writeLocalResultSlot,
      eventOperationState,
      rootEventOperationLifecycle,
      writeSequences,
      searchSessions,
    ],
  );
  const effectiveConfig = React.useMemo(
    () => mergeRuntimeRendererConfig(explicitConfig, inheritedConfig),
    [explicitConfig, inheritedConfig],
  );
  useRuntimeStateBindings({
    bindingContext: effectiveConfig.bindingContext,
    dataBindings: effectiveConfig.dataBindings,
    nodeId: node.id,
    repeatSource: node.repeat?.source,
    stateAdapter: effectiveConfig.stateAdapter,
  });
  const dispatchRuntimeEvent = React.useCallback(
    async (eventArgs: RuntimeComponentEventDispatchArgs) => {
      await dispatchRuntimeComponentEventWithReporting({
        ...eventArgs,
        apis: eventArgs.apis ?? effectiveConfig.apis,
        dataBindings: eventArgs.dataBindings ?? effectiveConfig.dataBindings,
        executeCapability: eventArgs.executeCapability ?? effectiveConfig.executeCapability,
        onDiagnostics: effectiveConfig.onDiagnostics,
        resultSlots: eventArgs.resultSlots ?? effectiveConfig.resultSlots,
        stateAdapter: eventArgs.stateAdapter ?? effectiveConfig.stateAdapter,
        writeResultSlot: eventArgs.writeResultSlot ?? effectiveConfig.writeResultSlot,
        writeSequences: eventArgs.writeSequences ?? effectiveConfig.writeSequences,
        searchSessions: eventArgs.searchSessions ?? effectiveConfig.searchSessions,
        eventOperationLifecycle:
          eventArgs.eventOperationLifecycle ?? effectiveConfig.eventOperationLifecycle,
        invocationSchedulingContext,
      });
    },
    [effectiveConfig, invocationSchedulingContext],
  );
  const effectiveRegistry = React.useMemo(
    () =>
      resolveRuntimeRegistry({
        propRegistry: registry,
        configRegistry: effectiveConfig.registry,
      }),
    [effectiveConfig.registry, registry],
  );
  const Component = effectiveRegistry[node.type];

  const repeatSyncResult = (() => {
    const { repeat } = node;
    if (!repeat) {
      return null;
    }

    return resolveRuntimeRepeatItemsSync(repeat, {
      capabilityValues: effectiveConfig.capabilityValues,
      context: effectiveConfig.bindingContext,
      dataBindings: effectiveConfig.dataBindings,
      executeCapability: effectiveConfig.executeCapability,
      node,
      resultSlots: effectiveConfig.resultSlots,
      stateAdapter: effectiveConfig.stateAdapter,
      writeResultSlot: effectiveConfig.writeResultSlot,
    });
  })();
  const repeatRequest = React.useMemo(
    () =>
      node.repeat && repeatSyncResult?.status === 'pending'
        ? {
            context: effectiveConfig.bindingContext,
            capabilityValues: effectiveConfig.capabilityValues,
            dataBindings: effectiveConfig.dataBindings,
            executeCapability: effectiveConfig.executeCapability,
            node,
            repeat: node.repeat,
            resultSlots: effectiveConfig.resultSlots,
            stateAdapter: effectiveConfig.stateAdapter,
            writeResultSlot: effectiveConfig.writeResultSlot,
          }
        : null,
    [
      node,
      repeatSyncResult?.status,
      effectiveConfig.bindingContext,
      effectiveConfig.capabilityValues,
      effectiveConfig.dataBindings,
      effectiveConfig.executeCapability,
      effectiveConfig.resultSlots,
      effectiveConfig.stateAdapter,
      effectiveConfig.writeResultSlot,
    ],
  );
  const repeatRequestToken = React.useMemo(() => (repeatRequest ? {} : null), [repeatRequest]);
  const [asyncRepeatResult, setAsyncRepeatResult] = React.useState<null | {
    readonly diagnostics: readonly DataSourceDiagnostic[];
    readonly items: readonly BindingValue[];
    readonly requestToken: object;
  }>(null);
  const repeatRequestIdRef = React.useRef(0);
  const lastRepeatDiagnosticsKeyRef = React.useRef<null | string>(null);

  React.useEffect(() => {
    repeatRequestIdRef.current += 1;
    const requestId = repeatRequestIdRef.current;
    if (repeatRequest === null || repeatRequestToken === null) {
      return undefined;
    }

    void (async () => {
      const result = await resolveRuntimeRepeatItemsAsync(repeatRequest.repeat, {
        capabilityValues: repeatRequest.capabilityValues,
        context: repeatRequest.context,
        dataBindings: repeatRequest.dataBindings,
        executeCapability: repeatRequest.executeCapability,
        node: repeatRequest.node,
        resultSlots: repeatRequest.resultSlots,
        stateAdapter: repeatRequest.stateAdapter,
        writeResultSlot: repeatRequest.writeResultSlot,
      });

      if (repeatRequestIdRef.current !== requestId) {
        return;
      }

      setAsyncRepeatResult({ ...result, requestToken: repeatRequestToken });
    })();

    return () => {
      repeatRequestIdRef.current += 1;
    };
  }, [repeatRequest, repeatRequestToken]);
  const currentAsyncRepeatResult =
    asyncRepeatResult?.requestToken === repeatRequestToken ? asyncRepeatResult : null;
  const repeatDiagnostics =
    repeatSyncResult?.status === 'ready'
      ? repeatSyncResult.diagnostics
      : currentAsyncRepeatResult?.diagnostics;

  React.useEffect(() => {
    if (!node.repeat || repeatDiagnostics === undefined) {
      return;
    }

    const diagnosticsKey = createRepeatDiagnosticsKey(node.id, repeatDiagnostics);
    if (lastRepeatDiagnosticsKeyRef.current === diagnosticsKey) {
      return;
    }

    lastRepeatDiagnosticsKeyRef.current = diagnosticsKey;
    effectiveConfig.onDiagnostics?.(repeatDiagnostics);
  }, [effectiveConfig, node, repeatDiagnostics]);

  const bindingResolvedProps = resolveRuntimeNodeProps({
    bindingContext: effectiveConfig.bindingContext,
    capabilityValues: effectiveConfig.capabilityValues,
    dataBindings: effectiveConfig.dataBindings,
    dbAdapter: effectiveConfig.dbAdapter,
    dbRealtimeAdapter: effectiveConfig.dbRealtimeAdapter,
    node,
    resultSlots: effectiveConfig.resultSlots,
    resultLifecycle: effectiveConfig.resultLifecycle,
    stateAdapter: effectiveConfig.stateAdapter,
  });
  const mediaResolvedProps = useRuntimeMediaProps({
    cache: mediaResolutionCache,
    mediaAssets: effectiveConfig.mediaAssets,
    props: bindingResolvedProps,
    resolveMediaAsset: effectiveConfig.resolveMediaAsset,
  });
  const resolvedProps = effectiveConfig.resolveNodeProps
    ? effectiveConfig.resolveNodeProps({ node, props: mediaResolvedProps })
    : mediaResolvedProps;

  const propsWithEvents = useRuntimeEventProps({
    component: Component,
    componentMeta: effectiveConfig.componentMeta?.[node.type],
    context: effectiveConfig.bindingContext,
    dataBindings: effectiveConfig.dataBindings,
    props: resolvedProps,
    disableActions: effectiveConfig.disableActions === true,
    dispatchComponentEvent: dispatchRuntimeEvent,
    node,
    resultSlots: effectiveConfig.resultSlots,
    resolveEventCapability: effectiveConfig.resolveEventCapability,
  });

  if (!Component) {
    const diagnostic = getUnknownComponentDiagnostic(node.type, effectiveRegistry);
    return (
      <View style={styles.errorBox}>
        <Text style={styles.errorTitle}>{diagnostic.title}</Text>
        <Text style={styles.errorText}>{diagnostic.suggestion}</Text>
        <Text style={styles.errorMeta}>{diagnostic.detail}</Text>
      </View>
    );
  }

  const repeatItems =
    repeatSyncResult?.status === 'ready' ? repeatSyncResult.items : currentAsyncRepeatResult?.items;
  const shouldRenderRepeatEmptyState = shouldRenderRuntimeRepeatEmptyState({
    diagnostics: repeatDiagnostics,
    items: repeatItems,
    status:
      repeatSyncResult?.status === 'ready'
        ? 'ready'
        : repeatSyncResult?.status === 'pending'
          ? 'pending'
          : currentAsyncRepeatResult
            ? 'ready'
            : undefined,
  });
  const renderedChildren = node.repeat
    ? repeatItems && repeatItems.length > 0
      ? repeatItems.flatMap((item, itemIndex) =>
          (node.children ?? []).map((child) => {
            const itemAlias = node.repeat?.itemAlias ?? 'item';
            const repeatKey = resolveRuntimeRepeatItemKey({
              item,
              itemAlias,
              index: itemIndex,
              keyPath: node.repeat?.keyPath,
            });

            return (
              <RuntimeRendererConfigProvider
                replace
                key={`${child.id}:${String(repeatKey)}`}
                value={effectiveConfig}
              >
                <RuntimeRenderer
                  bindingContext={createRuntimeRepeatBindingContext({
                    baseContext: effectiveConfig.bindingContext,
                    item,
                    index: itemIndex,
                    itemAlias,
                  })}
                  node={child}
                  registry={effectiveRegistry}
                />
              </RuntimeRendererConfigProvider>
            );
          }),
        )
      : shouldRenderRepeatEmptyState
        ? node.repeat.empty?.map((child) => (
            <RuntimeRendererConfigProvider replace key={child.id} value={effectiveConfig}>
              <RuntimeRenderer node={child} registry={effectiveRegistry} />
            </RuntimeRendererConfigProvider>
          ))
        : undefined
    : node.children?.map((child) => (
        <RuntimeRendererConfigProvider replace key={child.id} value={effectiveConfig}>
          <RuntimeRenderer node={child} registry={effectiveRegistry} />
        </RuntimeRendererConfigProvider>
      ));

  const slotProps = resolveRuntimeSlotProps({
    meta: effectiveConfig.componentMeta?.[node.type],
    node,
    renderSlotNode: (slotNode) => (
      <RuntimeRendererConfigProvider replace key={slotNode.id} value={effectiveConfig}>
        <RuntimeRenderer node={slotNode} registry={effectiveRegistry} />
      </RuntimeRendererConfigProvider>
    ),
  });

  const componentChildren = resolveRenderedChildren({
    propChildren: propsWithEvents.children as React.ReactNode,
    renderedChildren,
  });

  let content: React.ReactNode = (
    <Component {...propsWithEvents} {...slotProps}>
      {componentChildren}
    </Component>
  );
  if (effectiveConfig.wrapNode) {
    content = effectiveConfig.wrapNode({ node, rendered: content, isRoot });
  }

  return (
    <RuntimeMediaResolutionCacheProvider value={mediaResolutionCache}>
      <RuntimeRendererConfigProvider value={explicitConfig}>
        {content}
      </RuntimeRendererConfigProvider>
    </RuntimeMediaResolutionCacheProvider>
  );
}

const styles = StyleSheet.create({
  errorBox: {
    borderColor: '#ef4444',
    borderRadius: 8,
    borderWidth: 1,
    margin: 8,
    padding: 8,
  },
  errorTitle: {
    color: '#991b1b',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  errorText: {
    color: '#ef4444',
    fontWeight: '600',
  },
  errorMeta: {
    color: '#7f1d1d',
    fontSize: 12,
    marginTop: 4,
  },
});
