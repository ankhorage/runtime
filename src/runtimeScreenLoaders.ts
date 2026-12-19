import React from 'react';

import type {
  BindingLifecycleState,
  BindingValue,
  DataSourceDiagnostic,
  ScreenDataLoaderDefinition,
  ScreenSpec,
} from '@ankhorage/contracts';

import {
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
