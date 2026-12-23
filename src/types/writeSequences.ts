import type { BindingValue, DataSourceDiagnostic } from '@ankhorage/contracts';

/** Outcome of the durable write that leads one sequence member. */
export type WriteStatus = 'failed' | 'skipped' | 'succeeded';

export interface WriteSequenceRun {
  readonly diagnostics: readonly DataSourceDiagnostic[];
  readonly status: WriteStatus;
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
  readonly runAsync: (results: WriteSequenceResults) => Promise<WriteSequenceRun>;
}

export interface WriteSequences {
  scheduleAsync(member: WriteSequenceMember): Promise<WriteSequenceOutcome>;
  settleAsync(identity: string): Promise<WriteSequenceSettlement>;
}
