import type { Capability } from '@ankhorage/contracts/capability';

import type { BindingCapabilityOption } from '../../types/bindingMetadata.js';

/*** Find a selected capability option without coupling the lookup to any host-owned catalog. */
export function findBindingCapabilityOption(
  options: readonly BindingCapabilityOption[],
  capability: Capability['id'],
): BindingCapabilityOption | undefined {
  return options.find((option) => option.capability.id === capability);
}
