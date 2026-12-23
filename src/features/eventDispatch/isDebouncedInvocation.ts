import type { BindingInvocation } from '@ankhorage/contracts';

/*** Distinguishes the cancellable trailing debounce from a durable sequence member. */
export function isDebouncedInvocation(invocation: BindingInvocation): boolean {
  return invocation.schedule !== undefined && invocation.schedule.sequence === undefined;
}
