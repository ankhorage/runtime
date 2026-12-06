import type {
  BindingValue,
  ComponentDataBindingRegistry,
  DataSourceDiagnostic,
  DbAdapter,
  DbRealtimeAdapter,
  MediaAssetRegistry,
  StateAdapter,
  UiNode,
} from '@ankhorage/contracts';
import React from 'react';

import { StyleSheet, Text, View } from '#runtime-renderer-platform';

import type { ComponentRegistry } from './registry.js';
import {
  getUnknownComponentDiagnostic,
  resolveRenderedChildren,
  resolveRuntimeRegistry,
} from './rendering.js';
import {
  type RuntimeComponentEventDispatchArgs,
  type RuntimeEventCapabilityResolver,
  wrapRuntimeEventProps,
} from './runtimeActionRegistry.js';
import type { RuntimeBindingResultCache, RuntimeCapabilityExecutor } from './runtimeBindings.js';
import { dispatchRuntimeComponentEventWithReporting } from './runtimeEventExecution.js';
import {
  createRuntimeEventOperationBindingContext,
  createRuntimeEventOperationLifecycle,
  IDLE_RUNTIME_EVENT_OPERATION_STATE,
} from './runtimeEventOperationLifecycle.js';
import { createRuntimeInvocationScheduler } from './runtimeInvocationScheduler.js';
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
  isRoot?: boolean;
  registry?: ComponentRegistry;
  disableActions?: boolean;
  wrapNode?: (args: RuntimeRendererWrapArgs) => React.ReactNode;
  dbAdapter?: DbAdapter;
  dbRealtimeAdapter?: DbRealtimeAdapter;
  stateAdapter?: StateAdapter;
  bindingContext?: Record<string, unknown>;
  capabilityValues?: Readonly<Record<string, BindingValue | undefined>>;
  dataBindings?: ComponentDataBindingRegistry;
  mediaAssets?: MediaAssetRegistry;
  resolveMediaAsset?: RuntimeMediaAssetResolver;
  resultSlots?: RuntimeBindingResultCache;
  executeCapability?: RuntimeCapabilityExecutor;
  resolveEventCapability?: RuntimeEventCapabilityResolver;
  onDiagnostics?: (diagnostics: readonly DataSourceDiagnostic[]) => void;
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
    dataBindings,
    mediaAssets,
    resolveMediaAsset,
    resultSlots,
    executeCapability,
    resolveEventCapability,
    onDiagnostics,
  } = props;
  const inheritedConfig = useRuntimeRendererConfig();
  const executionContextId = React.useId();
  const rootInvocationScheduler = React.useMemo(() => createRuntimeInvocationScheduler(), []);
  React.useEffect(() => () => rootInvocationScheduler.dispose(), [rootInvocationScheduler]);
  const [rootEventOperationState, setRootEventOperationState] = React.useState(
    IDLE_RUNTIME_EVENT_OPERATION_STATE,
  );
  const rootEventOperationLifecycle = React.useMemo(
    () => createRuntimeEventOperationLifecycle(setRootEventOperationState),
    [],
  );
  const eventOperationState = isRoot
    ? rootEventOperationState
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
  const explicitConfig = React.useMemo(
    () => ({
      bindingContext: effectiveBindingContext,
      capabilityValues,
      dataBindings,
      dbAdapter,
      dbRealtimeAdapter,
      disableActions,
      executeCapability,
      resolveEventCapability,
      mediaAssets,
      resultSlots: effectiveResultSlots,
      onDiagnostics,
      registry,
      resolveMediaAsset,
      stateAdapter,
      wrapNode,
      writeResultSlot: inheritedConfig.writeResultSlot ?? writeLocalResultSlot,
      eventOperationLifecycle: isRoot
        ? rootEventOperationLifecycle
        : inheritedConfig.eventOperationLifecycle,
      invocationScheduler: isRoot ? rootInvocationScheduler : inheritedConfig.invocationScheduler,
      eventOperationState,
    }),
    [
      effectiveBindingContext,
      capabilityValues,
      dataBindings,
      dbAdapter,
      dbRealtimeAdapter,
      disableActions,
      executeCapability,
      resolveEventCapability,
      effectiveResultSlots,
      inheritedConfig.writeResultSlot,
      inheritedConfig.eventOperationLifecycle,
      inheritedConfig.invocationScheduler,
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
      rootInvocationScheduler,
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
        dataBindings: eventArgs.dataBindings ?? effectiveConfig.dataBindings,
        executeCapability: eventArgs.executeCapability ?? effectiveConfig.executeCapability,
        onDiagnostics: effectiveConfig.onDiagnostics,
        resultSlots: eventArgs.resultSlots ?? effectiveConfig.resultSlots,
        stateAdapter: eventArgs.stateAdapter ?? effectiveConfig.stateAdapter,
        writeResultSlot: eventArgs.writeResultSlot ?? effectiveConfig.writeResultSlot,
        eventOperationLifecycle:
          eventArgs.eventOperationLifecycle ?? effectiveConfig.eventOperationLifecycle,
        executionContextId,
        invocationScheduler: effectiveConfig.invocationScheduler,
      });
    },
    [effectiveConfig, executionContextId],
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
  const [asyncRepeatResult, setAsyncRepeatResult] = React.useState<{
    readonly requestToken: object;
    readonly items: readonly BindingValue[];
    readonly diagnostics: readonly DataSourceDiagnostic[];
  } | null>(null);
  const repeatRequestIdRef = React.useRef(0);
  const lastRepeatDiagnosticsKeyRef = React.useRef<string | null>(null);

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
                key={`${child.id}:${String(repeatKey)}`}
                replace
                value={effectiveConfig}
              >
                <RuntimeRenderer
                  node={child}
                  registry={effectiveRegistry}
                  bindingContext={createRuntimeRepeatBindingContext({
                    baseContext: effectiveConfig.bindingContext,
                    item,
                    itemAlias,
                  })}
                />
              </RuntimeRendererConfigProvider>
            );
          }),
        )
      : shouldRenderRepeatEmptyState
        ? node.repeat.empty?.map((child) => (
            <RuntimeRendererConfigProvider key={child.id} replace value={effectiveConfig}>
              <RuntimeRenderer node={child} registry={effectiveRegistry} />
            </RuntimeRendererConfigProvider>
          ))
        : undefined
    : node.children?.map((child) => (
        <RuntimeRendererConfigProvider key={child.id} replace value={effectiveConfig}>
          <RuntimeRenderer node={child} registry={effectiveRegistry} />
        </RuntimeRendererConfigProvider>
      ));

  const propsWithEvents = wrapRuntimeEventProps({
    context: effectiveConfig.bindingContext,
    dataBindings: effectiveConfig.dataBindings,
    props: resolvedProps,
    disableActions: effectiveConfig.disableActions === true,
    dispatchComponentEvent: dispatchRuntimeEvent,
    node,
    resultSlots: effectiveConfig.resultSlots,
    resolveEventCapability: effectiveConfig.resolveEventCapability,
  });

  const componentChildren = resolveRenderedChildren({
    propChildren: propsWithEvents.children as React.ReactNode,
    renderedChildren,
  });

  let content: React.ReactNode = <Component {...propsWithEvents}>{componentChildren}</Component>;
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
