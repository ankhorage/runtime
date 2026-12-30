import { isSerializableValue } from '@ankhorage/contracts';
import type { BindingEventCollectionInvocationErrorDetail } from '@ankhorage/contracts';

import type { RuntimeOperationFailureDetail } from '../../runtimeBindings.js';

/*** Projects only the declared public code and detail values into a failure result. */
export function createInvocationErrorDetail(
  code: string | undefined,
  details: RuntimeOperationFailureDetail | undefined,
): BindingEventCollectionInvocationErrorDetail | undefined {
  const serializableDetails =
    details !== undefined && isSerializableValue(details) ? details : undefined;
  return code === undefined && serializableDetails === undefined
    ? undefined
    : {
        ...(code === undefined ? {} : { code }),
        ...(serializableDetails === undefined ? {} : { details: serializableDetails }),
      };
}
