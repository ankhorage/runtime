import type { DataSourceDiagnostic } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import { isRecord } from '@ankhorage/utility/object';

import type { RuntimeOperationFailureDetail } from './runtimeBindings.js';

export type RuntimeEventOperationStatus = 'error' | 'idle' | 'loading' | 'success';

export interface RuntimeEventOperationState {
  readonly errorMessage: string;
  readonly loading: boolean;
  readonly status: RuntimeEventOperationStatus;
  readonly capability?: Capability['id'];
  /** Declared API error code of the failed operation; absent for every other state. */
  readonly errorCode?: string;
  /** Declared, typed failure values of the failed operation; absent for every other state. */
  readonly failureDetail?: RuntimeOperationFailureDetail;
  readonly nodeId?: string;
}

export interface RuntimeEventOperationInvocation {
  readonly id: number;
}

export interface RuntimeEventOperationLifecycle {
  cancel(invocation: RuntimeEventOperationInvocation): void;
  fail(
    invocation: RuntimeEventOperationInvocation,
    message: string,
    errorCode?: string,
    failureDetail?: RuntimeOperationFailureDetail,
  ): void;
  start(args: {
    readonly capability: Capability['id'];
    readonly nodeId: string;
  }): RuntimeEventOperationInvocation | undefined;
  succeed(invocation: RuntimeEventOperationInvocation): void;
}

export const IDLE_RUNTIME_EVENT_OPERATION_STATE: RuntimeEventOperationState = {
  errorMessage: '',
  loading: false,
  status: 'idle',
};

/**
 * Creates a single-flight lifecycle controller for component-triggered API operations.
 *
 * @param onStateChange - Receives bindable lifecycle snapshots.
 * @returns A controller that rejects concurrent starts and ignores stale completions.
 */
export function createRuntimeEventOperationLifecycle(
  onStateChange: (state: RuntimeEventOperationState) => void,
): RuntimeEventOperationLifecycle {
  let nextInvocationId = 0;
  let activeInvocationId: number | undefined;
  let activeCapability: Capability['id'] | undefined;
  let activeNodeId: string | undefined;
  const finish = createRuntimeEventOperationFinish({
    clearActiveInvocation: () => {
      activeInvocationId = undefined;
    },
    getActive: () => ({ activeCapability, activeInvocationId, activeNodeId }),
    onStateChange,
  });
  return {
    start({ capability, nodeId }) {
      if (activeInvocationId !== undefined) return undefined;
      nextInvocationId += 1;
      activeInvocationId = nextInvocationId;
      activeNodeId = nodeId;
      activeCapability = capability;
      onStateChange({ status: 'loading', loading: true, errorMessage: '', nodeId, capability });
      return { id: activeInvocationId };
    },
    cancel(invocation) {
      if (activeInvocationId !== invocation.id) return;
      activeInvocationId = undefined;
      activeCapability = undefined;
      activeNodeId = undefined;
      onStateChange(IDLE_RUNTIME_EVENT_OPERATION_STATE);
    },
    succeed(invocation) {
      finish(invocation, 'success', '');
    },
    fail(invocation, message, errorCode, failureDetail) {
      finish(invocation, 'error', message, errorCode, failureDetail);
    },
  };
}

/*** Creates the completion boundary that ignores stale invocations before emitting their state. */
function createRuntimeEventOperationFinish(args: {
  readonly clearActiveInvocation: () => void;
  readonly getActive: () => {
    readonly activeCapability: Capability['id'] | undefined;
    readonly activeInvocationId: number | undefined;
    readonly activeNodeId: string | undefined;
  };
  readonly onStateChange: (state: RuntimeEventOperationState) => void;
}) {
  return (
    invocation: RuntimeEventOperationInvocation,
    status: Extract<RuntimeEventOperationStatus, 'error' | 'success'>,
    errorMessage: string,
    errorCode?: string,
    failureDetail?: RuntimeOperationFailureDetail,
  ) => {
    const active = args.getActive();
    if (active.activeInvocationId !== invocation.id) return;
    args.onStateChange(
      createRuntimeEventOperationState({
        activeCapability: active.activeCapability,
        activeNodeId: active.activeNodeId,
        errorCode,
        errorMessage,
        failureDetail,
        status,
      }),
    );
    args.clearActiveInvocation();
  };
}

/*** Creates one completed lifecycle snapshot without retaining omitted failure information. */
function createRuntimeEventOperationState(args: {
  readonly activeCapability: Capability['id'] | undefined;
  readonly activeNodeId: string | undefined;
  readonly errorCode: string | undefined;
  readonly errorMessage: string;
  readonly failureDetail: RuntimeOperationFailureDetail | undefined;
  readonly status: Extract<RuntimeEventOperationStatus, 'error' | 'success'>;
}): RuntimeEventOperationState {
  return {
    status: args.status,
    loading: false,
    errorMessage: args.errorMessage,
    ...(args.errorCode === undefined ? {} : { errorCode: args.errorCode }),
    ...(args.failureDetail === undefined ? {} : { failureDetail: args.failureDetail }),
    nodeId: args.activeNodeId,
    capability: args.activeCapability,
  };
}

/**
 * Adds the public Runtime event-operation namespace without replacing caller context.
 *
 * @param context - Existing manifest binding context.
 * @param state - Current event-operation lifecycle snapshot.
 * @returns Context exposing `runtime.eventOperation` for ordinary context bindings.
 */
export function createRuntimeEventOperationBindingContext(
  context: Record<string, unknown> | undefined,
  state: RuntimeEventOperationState,
): Record<string, unknown> {
  const runtime = isRecord(context?.runtime) ? context.runtime : {};

  return {
    ...(context ?? {}),
    runtime: {
      ...runtime,
      eventOperation: state,
    },
  };
}

/*** Returns the credential-safe error copy exposed through the public renderer context. */
export function resolveRuntimeEventOperationErrorMessage(
  _diagnostics: readonly DataSourceDiagnostic[],
): string {
  return 'The operation could not be completed. Please try again.';
}
