import type { Capability } from '@ankhorage/contracts/capability';

import { resolveRuntimeEventOperationErrorMessage } from '../../runtimeEventOperationLifecycle.js';
import type { EventDispatch } from '../../types/eventDispatch.js';

import { createUndispatchedDiagnostic } from './createUndispatchedDiagnostic.js';

/*** Fails an invocation that could not join its write sequence, observably for the event. */
export function failUndispatchedInvocation(
  { args, diagnostics }: EventDispatch,
  capability: Capability['id'],
): void {
  diagnostics.push(createUndispatchedDiagnostic(capability));
  const lifecycle = args.eventOperationLifecycle;
  const operation = lifecycle?.start({ capability, nodeId: args.node.id });
  if (operation !== undefined) {
    lifecycle?.fail(operation, resolveRuntimeEventOperationErrorMessage(diagnostics));
  }
}
