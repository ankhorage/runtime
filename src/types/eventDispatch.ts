import type {
  BindingCondition,
  BindingInvocation,
  BindingValue,
  DataSourceDiagnostic,
} from '@ankhorage/contracts';

import type { RuntimeComponentEventDispatchArgs } from '../runtimeActionRegistry.js';

import type { WriteSequenceRun, WriteStatus } from './writeSequences.js';

export interface EventBinding {
  readonly target: BindingInvocation;
  readonly when?: BindingCondition;
}

/** Sequence identities of one invocation, resolved when its event fired. */
export interface SequenceIdentities {
  readonly awaited?: string;
  readonly written?: string;
}

export interface RuntimeEventBindingsDispatchArgs extends RuntimeComponentEventDispatchArgs {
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
  /** A durable write is never dropped because another operation is already running. */
  readonly holdsDurableWrite: boolean;
  readonly identities: readonly SequenceIdentities[];
  readonly resultSlots: Record<string, BindingValue | undefined>;
  readonly dispatchAsync: (args: RuntimeEventBindingsDispatchArgs) => Promise<WriteSequenceRun>;
}

/** Where dispatch continues after one binding; no `next` index ends the event. */
export interface EventBindingStep {
  readonly next?: number;
  readonly status?: WriteStatus;
}
