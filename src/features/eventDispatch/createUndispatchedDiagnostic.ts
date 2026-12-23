import type { DataSourceDiagnostic } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';

/*** Describes an invocation withheld because its write sequence is unusable or has failed. */
export function createUndispatchedDiagnostic(capability: Capability['id']): DataSourceDiagnostic {
  return {
    code: 'adapter-error',
    message: `Capability '${capability}' was not dispatched because its write sequence is unresolved or failed.`,
    severity: 'error',
  };
}
