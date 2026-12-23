import type { Capability } from '@ankhorage/contracts/capability';

import {
  resolveRuntimeEventOperationErrorMessage,
  type RuntimeEventOperationInvocation,
} from '../../runtimeEventOperationLifecycle.js';
import type { EventDispatch } from '../../types/eventDispatch.js';

interface BindingOperation {
  /*** Whether another running operation forbids dispatching this invocation. */
  readonly rejected: boolean;
  cancel(): void;
  settle(succeeded: boolean): void;
}

/***
 * Claims the single-flight event operation for one invocation. A background sequence write never
 * occupies it while running and only reports its outcome.
 */
export function createBindingOperation(
  { args, diagnostics, holdsDurableWrite }: EventDispatch,
  capability: Capability['id'],
  isBackground: boolean,
): BindingOperation {
  const lifecycle = args.eventOperationLifecycle;
  const start = () => lifecycle?.start({ capability, nodeId: args.node.id });
  const claimed: RuntimeEventOperationInvocation | undefined = isBackground ? undefined : start();

  return {
    rejected:
      !isBackground && lifecycle !== undefined && claimed === undefined && !holdsDurableWrite,
    cancel() {
      if (claimed !== undefined) lifecycle?.cancel(claimed);
    },
    settle(succeeded) {
      const operation = isBackground ? start() : claimed;
      if (operation === undefined) return;
      if (succeeded) lifecycle?.succeed(operation);
      else lifecycle?.fail(operation, resolveRuntimeEventOperationErrorMessage(diagnostics));
    },
  };
}
