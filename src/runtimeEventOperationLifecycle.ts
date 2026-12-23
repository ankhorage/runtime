import type { DataSourceDiagnostic } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import { isRecord } from '@ankhorage/utility/object';

export type RuntimeEventOperationStatus = 'error' | 'idle' | 'loading' | 'success';

export interface RuntimeEventOperationState {
  readonly errorMessage: string;
  readonly loading: boolean;
  readonly status: RuntimeEventOperationStatus;
  readonly capability?: Capability['id'];
  /** Declared validation error code of the failed operation; absent for every other state. */
  readonly errorCode?: string;
  readonly nodeId?: string;
}

export interface RuntimeEventOperationInvocation {
  readonly id: number;
}

export interface RuntimeEventOperationLifecycle {
  cancel(invocation: RuntimeEventOperationInvocation): void;
  fail(invocation: RuntimeEventOperationInvocation, message: string, errorCode?: string): void;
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

  const finish = (
    invocation: RuntimeEventOperationInvocation,
    status: Extract<RuntimeEventOperationStatus, 'error' | 'success'>,
    errorMessage: string,
    errorCode?: string,
  ) => {
    if (activeInvocationId !== invocation.id) return;

    onStateChange({
      status,
      loading: false,
      errorMessage,
      ...(errorCode === undefined ? {} : { errorCode }),
      nodeId: activeNodeId,
      capability: activeCapability,
    });
    activeInvocationId = undefined;
  };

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
    fail(invocation, message, errorCode) {
      finish(invocation, 'error', message, errorCode);
    },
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
