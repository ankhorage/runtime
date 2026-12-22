import React from 'react';

import type {
  BindingCollectionItemEnrichment,
  BindingLifecycleState,
  BindingValue,
  DataSourceDiagnostic,
  ScreenDataLoaderDefinition,
  ScreenSpec,
} from '@ankhorage/contracts';
import { isRecord } from '@ankhorage/utility/object';

import {
  applyRuntimeBindingDataPath,
  executeRuntimeBindingInvocation,
  resolveBindingInputMapSync,
  type RuntimeBindingResolutionContext,
  type RuntimeBindingResultCache,
  type RuntimeBindingResultLifecycle,
  type RuntimeBindingResultWriter,
  type RuntimeCapabilityExecutor,
} from './runtimeBindings.js';

export interface RuntimeScreenOperationLoaderState {
  readonly dependencyKey: string;
  readonly diagnostics: readonly DataSourceDiagnostic[];
  readonly renderVersion: number;
  readonly resultLifecycle: RuntimeBindingResultLifecycle;
  readonly resultSlots: RuntimeBindingResultCache;
}

export interface RuntimeScreenOperationLoaderExecutionResult {
  readonly dependencyKey: string;
  readonly diagnostics: readonly DataSourceDiagnostic[];
  readonly resultLifecycle: RuntimeBindingResultLifecycle;
  readonly resultSlots: RuntimeBindingResultCache;
}

interface RuntimeScreenOperationLoaderRequestLifecycle {
  invalidate(): void;
  isCurrent(args: { readonly dependencyKey: string; readonly requestId: number }): boolean;
  start(dependencyKey: string): number | undefined;
}

/*** Tracks one active screen-loader request per effective dependency key. */
export function createRuntimeScreenOperationLoaderRequestLifecycle(): RuntimeScreenOperationLoaderRequestLifecycle {
  let dependencyKey: string | undefined;
  let requestId = 0;

  return {
    invalidate() {
      requestId += 1;
    },
    start(nextDependencyKey) {
      if (nextDependencyKey === dependencyKey) return undefined;
      dependencyKey = nextDependencyKey;
      requestId += 1;
      return requestId;
    },
    isCurrent(args) {
      return args.dependencyKey === dependencyKey && args.requestId === requestId;
    },
  };
}

/*** Returns the portable capability invocations authored on a screen. */
export function resolveScreenOperationLoaders(
  screen: ScreenSpec,
): readonly ScreenDataLoaderDefinition[] {
  return screen.dataLoaders ?? [];
}

/*** Creates a deterministic loader request key from resolved inputs and declared result slots. */
export function createRuntimeScreenLoaderRequestKey(args: {
  readonly loaders: readonly ScreenDataLoaderDefinition[];
  readonly screenId: string;
  readonly bindingContext?: Record<string, unknown>;
  readonly capabilityValues?: Readonly<Record<string, BindingValue | undefined>>;
  readonly resultSlots?: RuntimeBindingResultCache;
  readonly stateAdapter?: RuntimeBindingResolutionContext['stateAdapter'];
}): string {
  return stableSerialize({
    loaders: args.loaders.map((loader) => ({
      capability: loader.capability,
      input: resolveBindingInputMapSync(loader.input, {
        capabilityValues: args.capabilityValues,
        context: args.bindingContext,
        resultSlots: args.resultSlots,
        stateAdapter: args.stateAdapter,
      }),
      result: loader.result,
    })),
    screenId: args.screenId,
  });
}

/*** Constructs a pending state for capability-backed screen loaders. */
export function createPendingRuntimeScreenOperationLoaderState(args: {
  readonly dependencyKey: string;
  readonly loaders?: readonly ScreenDataLoaderDefinition[];
  readonly previousState?: RuntimeScreenOperationLoaderState;
}): RuntimeScreenOperationLoaderState {
  return {
    dependencyKey: args.dependencyKey,
    diagnostics: [],
    resultSlots: {},
    resultLifecycle: Object.fromEntries(
      (args.loaders ?? []).flatMap((loader) =>
        loader.result === undefined ? [] : [[loader.result, 'loading'] as const],
      ),
    ),
    renderVersion: (args.previousState?.renderVersion ?? -1) + 1,
  };
}

/*** Executes screen loaders through the same invocation and result-slot machinery as events. */
export async function executeRuntimeScreenOperationLoaders(args: {
  readonly loaders: readonly ScreenDataLoaderDefinition[];
  readonly screen: ScreenSpec;
  readonly bindingContext?: Record<string, unknown>;
  readonly capabilityValues?: Readonly<Record<string, BindingValue | undefined>>;
  readonly executeCapability?: RuntimeCapabilityExecutor;
  readonly resultSlots?: RuntimeBindingResultCache;
  readonly stateAdapter?: RuntimeBindingResolutionContext['stateAdapter'];
}): Promise<RuntimeScreenOperationLoaderExecutionResult> {
  const resultSlots: Record<string, BindingValue | undefined> = { ...(args.resultSlots ?? {}) };
  const resultLifecycle: Record<string, BindingLifecycleState> = {};
  const diagnostics: DataSourceDiagnostic[] = [];
  const writeResultSlot: RuntimeBindingResultWriter = (slot, value) => {
    resultSlots[slot] = value;
  };

  for (const loader of args.loaders) {
    try {
      const result = await executeRuntimeBindingInvocation(
        loader,
        {
          capabilityValues: args.capabilityValues,
          context: args.bindingContext,
          executeCapability: args.executeCapability,
          resultSlots,
          stateAdapter: args.stateAdapter,
          writeResultSlot,
        },
        { node: args.screen.root },
        diagnostics,
      );
      if (result?.ok && loader.enrich !== undefined && loader.result !== undefined) {
        resultSlots[loader.result] = await enrichRuntimeScreenLoaderCollectionAsync({
          bindingContext: args.bindingContext,
          capabilityValues: args.capabilityValues,
          diagnostics,
          enrichment: loader.enrich,
          executeCapability: args.executeCapability,
          loaderResult: result.data,
          resultSlots,
          screen: args.screen,
          stateAdapter: args.stateAdapter,
        });
      }
      if (loader.result !== undefined && result?.ok !== true)
        resultLifecycle[loader.result] = 'error';
    } catch {
      diagnostics.push({
        code: 'adapter-error',
        message: `Capability '${loader.capability}' could not be completed. Please try again.`,
        severity: 'error',
      });
      if (loader.result !== undefined) resultLifecycle[loader.result] = 'error';
    }
  }

  return {
    dependencyKey: createRuntimeScreenLoaderRequestKey({
      bindingContext: args.bindingContext,
      capabilityValues: args.capabilityValues,
      loaders: args.loaders,
      resultSlots: args.resultSlots,
      screenId: args.screen.id,
      stateAdapter: args.stateAdapter,
    }),
    diagnostics,
    resultSlots,
    resultLifecycle,
  };
}

/*** Enriches every collection record sequentially while retaining the loader result's shape. */
async function enrichRuntimeScreenLoaderCollectionAsync(args: {
  readonly diagnostics: DataSourceDiagnostic[];
  readonly enrichment: BindingCollectionItemEnrichment;
  readonly loaderResult: BindingValue;
  readonly resultSlots: RuntimeBindingResultCache;
  readonly screen: ScreenSpec;
  readonly bindingContext?: Record<string, unknown>;
  readonly capabilityValues?: Readonly<Record<string, BindingValue | undefined>>;
  readonly executeCapability?: RuntimeCapabilityExecutor;
  readonly stateAdapter?: RuntimeBindingResolutionContext['stateAdapter'];
}): Promise<BindingValue> {
  const collection = applyRuntimeBindingDataPath(args.loaderResult, args.enrichment.path);
  if (!isRuntimeBindingArray(collection)) {
    args.diagnostics.push({
      code: 'invalid-config',
      message: `Collection enrichment path '${args.enrichment.path}' must resolve to an array.`,
      severity: 'error',
    });
    return args.loaderResult;
  }

  const items: BindingValue[] = [];
  for (const item of collection) {
    items.push(await enrichRuntimeScreenLoaderCollectionItemAsync({ ...args, item }));
  }

  return replaceRuntimeBindingDataPath(args.loaderResult, args.enrichment.path, items);
}

/*** Reads one collection record through the canonical invocation boundary without losing the source. */
async function enrichRuntimeScreenLoaderCollectionItemAsync(args: {
  readonly diagnostics: DataSourceDiagnostic[];
  readonly enrichment: BindingCollectionItemEnrichment;
  readonly item: BindingValue;
  readonly resultSlots: RuntimeBindingResultCache;
  readonly screen: ScreenSpec;
  readonly bindingContext?: Record<string, unknown>;
  readonly capabilityValues?: Readonly<Record<string, BindingValue | undefined>>;
  readonly executeCapability?: RuntimeCapabilityExecutor;
  readonly stateAdapter?: RuntimeBindingResolutionContext['stateAdapter'];
}): Promise<BindingValue> {
  try {
    const itemResult = await executeRuntimeBindingInvocation(
      args.enrichment.item,
      {
        capabilityValues: {
          ...args.capabilityValues,
          'runtime.repeat.item': args.item,
        },
        context: args.bindingContext,
        executeCapability: args.executeCapability,
        resultSlots: args.resultSlots,
        stateAdapter: args.stateAdapter,
        writeResultSlot: () => undefined,
      },
      { node: args.screen.root },
      args.diagnostics,
    );
    return itemResult?.ok
      ? appendRuntimeScreenLoaderItemResult(
          args.item,
          args.enrichment.item.result ?? '',
          itemResult.data,
        )
      : args.item;
  } catch {
    args.diagnostics.push({
      code: 'adapter-error',
      message: `Capability '${args.enrichment.item.capability}' could not be completed. Please try again.`,
      severity: 'error',
    });
    return args.item;
  }
}

/*** Adds a successful item result without replacing its identity or existing metadata. */
function appendRuntimeScreenLoaderItemResult(
  item: BindingValue,
  resultSlot: string,
  value: BindingValue,
): BindingValue {
  return isRuntimeBindingRecord(item) ? { ...item, [resultSlot]: value } : item;
}

/*** Replaces an existing dotted collection path without creating or removing parent values. */
function replaceRuntimeBindingDataPath(
  value: BindingValue,
  path: string,
  replacement: readonly BindingValue[],
): BindingValue {
  if (path.length === 0) return [...replacement];
  const [head, ...tail] = path.split('.');
  if (head === undefined) return value;
  if (isRuntimeBindingArray(value)) {
    const index = /^(0|[1-9]\\d*)$/.test(head) ? Number(head) : undefined;
    if (index === undefined || value[index] === undefined) return value;
    return value.map((entry, entryIndex) =>
      entryIndex === index
        ? replaceRuntimeBindingDataPath(entry, tail.join('.'), replacement)
        : entry,
    );
  }
  if (!isRuntimeBindingRecord(value) || !Object.hasOwn(value, head)) return value;
  const current = value[head];
  if (current === undefined) return value;
  return {
    ...value,
    [head]: replaceRuntimeBindingDataPath(current, tail.join('.'), replacement),
  };
}

/*** Narrows a serializable object value to a record with serializable field values. */
function isRuntimeBindingRecord(
  value: BindingValue,
): value is Readonly<Record<string, BindingValue>> {
  return isRecord(value);
}

/*** Narrows a serializable binding value to an array with serializable entries. */
function isRuntimeBindingArray(value: BindingValue | undefined): value is readonly BindingValue[] {
  return Array.isArray(value);
}

/*** Runs screen capability invocations when their serialized request input changes. */
export function useRuntimeScreenOperationLoaders(args: {
  readonly screen: ScreenSpec;
  readonly bindingContext?: Record<string, unknown>;
  readonly capabilityValues?: Readonly<Record<string, BindingValue | undefined>>;
  readonly executeCapability?: RuntimeCapabilityExecutor;
  readonly resultSlots?: RuntimeBindingResultCache;
  readonly stateAdapter?: RuntimeBindingResolutionContext['stateAdapter'];
  readonly onDiagnostics?: (diagnostics: readonly DataSourceDiagnostic[]) => void;
}): RuntimeScreenOperationLoaderState {
  const { onDiagnostics } = args;
  const loaders = React.useMemo(() => resolveScreenOperationLoaders(args.screen), [args.screen]);
  const dependencyKey = React.useMemo(
    () =>
      createRuntimeScreenLoaderRequestKey({
        bindingContext: args.bindingContext,
        capabilityValues: args.capabilityValues,
        loaders,
        resultSlots: args.resultSlots,
        screenId: args.screen.id,
        stateAdapter: args.stateAdapter,
      }),
    [
      args.bindingContext,
      args.capabilityValues,
      args.resultSlots,
      args.screen.id,
      args.stateAdapter,
      loaders,
    ],
  );
  const [state, setState] = React.useState<RuntimeScreenOperationLoaderState>(() =>
    createPendingRuntimeScreenOperationLoaderState({ dependencyKey, loaders }),
  );
  const requestLifecycle = React.useRef(createRuntimeScreenOperationLoaderRequestLifecycle());

  React.useEffect(() => {
    if (loaders.length === 0) {
      requestLifecycle.current.invalidate();
      return;
    }
    const requestId = requestLifecycle.current.start(dependencyKey);
    if (requestId === undefined) return;
    void executeRuntimeScreenOperationLoaders({
      bindingContext: args.bindingContext,
      capabilityValues: args.capabilityValues,
      executeCapability: args.executeCapability,
      loaders,
      resultSlots: args.resultSlots,
      screen: args.screen,
      stateAdapter: args.stateAdapter,
    }).then((result) => {
      if (requestLifecycle.current.isCurrent({ dependencyKey, requestId })) {
        setState((current) => ({
          ...result,
          renderVersion:
            current.dependencyKey === dependencyKey
              ? current.renderVersion
              : current.renderVersion + 1,
        }));
      }
    });
  }, [
    args.bindingContext,
    args.capabilityValues,
    args.executeCapability,
    args.resultSlots,
    args.screen,
    args.stateAdapter,
    dependencyKey,
    loaders,
  ]);

  React.useEffect(
    () => () => {
      requestLifecycle.current.invalidate();
    },
    [],
  );

  React.useEffect(() => {
    if (state.diagnostics.length > 0) onDiagnostics?.(state.diagnostics);
  }, [onDiagnostics, state.diagnostics]);

  return state.dependencyKey === dependencyKey
    ? state
    : createPendingRuntimeScreenOperationLoaderState({
        dependencyKey,
        loaders,
        previousState: state,
      });
}

function stableSerialize(value: unknown): string {
  return JSON.stringify(value);
}
