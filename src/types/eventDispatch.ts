import type {
  BindingCondition,
  BindingEventCollectionInvocation,
  BindingFederatedSearch,
  BindingInvocation,
  BindingSearchContinuation,
  BindingValue,
  DataSourceDiagnostic,
} from '@ankhorage/contracts';

import type { RuntimeComponentEventDispatchArgs } from '../runtimeActionRegistry.js';

import type { WriteSequenceRun, WriteStatus } from './writeSequences.js';

export interface EventBinding {
  readonly target:
    | BindingEventCollectionInvocation
    | BindingFederatedSearch
    | BindingInvocation
    | BindingSearchContinuation;
  readonly when?: BindingCondition;
}

/** Sequence identities of one invocation, resolved when its event fired. */
export interface SequenceIdentities {
  readonly awaited?: string;
  readonly written?: string;
}

export interface RuntimeEventBindingsDispatchArgs extends RuntimeComponentEventDispatchArgs {
  /** Set while re-applying commit steps, so that no binding counts as the durable write. */
  readonly recommit?: boolean;
  /** Identities aligned with the dispatched bindings. */
  readonly sequenceIdentities?: readonly SequenceIdentities[];
  /** Set while dispatching a sequence member, whose first binding is the durable write. */
  readonly sequenceMember?: boolean;
}

/** State shared by the bindings of one event dispatch. */
export interface EventDispatch {
  readonly args: RuntimeEventBindingsDispatchArgs;
  readonly bindings: readonly EventBinding[];
  readonly diagnostics: DataSourceDiagnostic[];
  readonly eventName: string;
  readonly identities: readonly SequenceIdentities[];
  readonly resultSlots: Record<string, BindingValue | undefined>;
  readonly dispatchAsync: (args: RuntimeEventBindingsDispatchArgs) => Promise<WriteSequenceRun>;
}

/** Where dispatch continues after one binding; no `next` index ends the event. */
export interface EventBindingStep {
  /** Public failure code of a failed sequence write. */
  readonly errorCode?: string;
  readonly next?: number;
  readonly recommitAsync?: WriteSequenceRun['recommitAsync'];
  readonly status?: WriteStatus;
}
