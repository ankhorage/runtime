import type { BindingValue, DataSourceDiagnostic } from '@ankhorage/contracts';

import type { RuntimeEventOperationState } from '../runtimeEventOperationLifecycle.js';

/** Outcome of the durable write that leads one sequence member. */
export type WriteStatus = 'failed' | 'skipped' | 'succeeded';

export interface WriteSequenceRun {
  readonly diagnostics: readonly DataSourceDiagnostic[];
  readonly status: WriteStatus;
  /** Public failure code of the durable write; absent when it did not report a declared one. */
  readonly errorCode?: string;
  /**
   * Set when storing a write's outcome failed: applies the outstanding state steps. The sequence
   * must run it successfully before it writes again.
   */
  readonly recommitAsync?: () => Promise<WriteSequenceRun>;
}

/** A replaced member never ran; its dependent actions belong to the newer member. */
export interface WriteSequenceOutcome {
  readonly diagnostics: readonly DataSourceDiagnostic[];
  readonly status: 'replaced' | WriteStatus;
}

/** Result slots written by sequence members, shared until the sequence becomes idle. */
export type WriteSequenceResults = Record<string, BindingValue | undefined>;

export interface WriteSequenceSettlement {
  readonly resultSlots: Readonly<WriteSequenceResults>;
  readonly succeeded: boolean;
}

export interface WriteSequenceMember {
  readonly delayMs: number;
  readonly identity: string;
  /** Reported through `runtime.eventOperation` while the sequence saves. */
  readonly operation: Pick<RuntimeEventOperationState, 'capability' | 'nodeId'>;
  readonly runAsync: (results: WriteSequenceResults) => Promise<WriteSequenceRun>;
}

export interface WriteSequences {
  readonly getState: () => RuntimeEventOperationState;
  readonly scheduleAsync: (member: WriteSequenceMember) => Promise<WriteSequenceOutcome>;
  readonly settleAsync: (identity: string) => Promise<WriteSequenceSettlement>;
  readonly subscribe: (listener: () => void) => () => void;
}
