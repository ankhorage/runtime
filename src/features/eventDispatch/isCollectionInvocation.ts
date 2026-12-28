import type { BindingEventCollectionInvocation, BindingInvocation } from '@ankhorage/contracts';

/*** Identifies the published aggregate collection-write event target. */
export function isCollectionInvocation(
  target: BindingEventCollectionInvocation | BindingInvocation,
): target is BindingEventCollectionInvocation {
  return 'source' in target;
}
