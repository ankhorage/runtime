import type { ApiDefinitionRegistry, DataSourceDiagnostic } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';

import { resolveApiCapabilityTarget } from '../apiCapabilities/resolveApiCapabilityTarget.js';

/***
 * Returns the failure code of one invocation that may be bound publicly: an error diagnostic code
 * that exactly equals a `validationError` code declared by the invoked API operation. Every other
 * diagnostic code, and every message, stays private to diagnostics.
 */
export function resolveEventOperationErrorCode(
  apis: ApiDefinitionRegistry | undefined,
  capability: Capability['id'],
  diagnostics: readonly DataSourceDiagnostic[],
): string | undefined {
  const target = apis === undefined ? undefined : resolveApiCapabilityTarget(capability, apis);
  if (target === undefined) return undefined;
  const codes = Object.values(target.api.endpoints).find(({ id }) => id === target.endpointId)
    ?.operations[target.operationId]?.validationError?.codes;

  return diagnostics.find(
    ({ code, severity }) => severity === 'error' && codes?.includes(code) === true,
  )?.code;
}
