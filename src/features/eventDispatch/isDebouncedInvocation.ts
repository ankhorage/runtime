import type { BindingFederatedSearch, BindingInvocation } from '@ankhorage/contracts';

/*** Distinguishes the cancellable trailing debounce from a durable sequence member. */
export function isDebouncedInvocation(
  invocation: BindingFederatedSearch | BindingInvocation,
): boolean {
  return (
    invocation.schedule !== undefined &&
    !('sequence' in invocation.schedule && invocation.schedule.sequence !== undefined)
  );
}
