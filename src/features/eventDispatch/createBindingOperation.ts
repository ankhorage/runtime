import type { Capability } from '@ankhorage/contracts/capability';

import type { RuntimeOperationFailureDetail } from '../../runtimeBindings.js';
import {
  resolveRuntimeEventOperationErrorMessage,
  type RuntimeEventOperationInvocation,
} from '../../runtimeEventOperationLifecycle.js';
import type { EventDispatch } from '../../types/eventDispatch.js';

import { resolveEventOperationErrorCode } from './resolveEventOperationErrorCode.js';

interface BindingOperation {
  /*** Whether another running operation forbids dispatching this invocation. */
  readonly rejected: boolean;
  cancel(): void;
  /*** Reports the outcome and returns the public failure code of this invocation, if any. */
  settle(succeeded: boolean, failureDetail?: RuntimeOperationFailureDetail): string | undefined;
}

/***
 * Claims the single-flight event operation for one invocation. A durable commit step, the sequence
 * write or a local state update storing its outcome, neither occupies it nor is rejected by it.
 */
export function createBindingOperation(
  { args, diagnostics }: EventDispatch,
  capability: Capability['id'],
  isSequenceWrite: boolean,
): BindingOperation {
  const isCommitStep =
    args.sequenceMember === true && (isSequenceWrite || capability.startsWith('state.'));
  const lifecycle = args.eventOperationLifecycle;
  const start = () => lifecycle?.start({ capability, nodeId: args.node.id });
  const claimed: RuntimeEventOperationInvocation | undefined = isCommitStep ? undefined : start();
  const firstOwnDiagnostic = diagnostics.length;

  return {
    rejected: !isCommitStep && lifecycle !== undefined && claimed === undefined,
    cancel() {
      if (claimed !== undefined) lifecycle?.cancel(claimed);
    },
    settle(succeeded, failureDetail) {
      const own = diagnostics.slice(firstOwnDiagnostic);
      const errorCode = succeeded
        ? undefined
        : resolveEventOperationErrorCode(args.apis, capability, own);
      const operation = isCommitStep ? start() : claimed;
      if (operation === undefined) return errorCode;
      if (succeeded) lifecycle?.succeed(operation);
      else {
        const message = resolveRuntimeEventOperationErrorMessage(diagnostics);
        lifecycle?.fail(operation, message, errorCode, failureDetail);
      }
      return errorCode;
    },
  };
}
