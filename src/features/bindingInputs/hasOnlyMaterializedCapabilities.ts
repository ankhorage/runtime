import type { BindingCapabilityReference, BindingInputMap } from '@ankhorage/contracts';
import { isRecord } from '@ankhorage/utility/object';

/***
 * Whether every capability an input map references is already readable, so the map can be resolved
 * without executing one. Literal values are data and are not inspected.
 */
export function hasOnlyMaterializedCapabilities(
  input: BindingInputMap | undefined,
  isMaterialized: (reference: BindingCapabilityReference) => boolean,
): boolean {
  const visit = (node: unknown): boolean => {
    if (Array.isArray(node)) return node.every(visit);
    if (!isRecord(node) || node.kind === 'literal') return true;
    return isCapabilityReference(node) ? isMaterialized(node) : Object.values(node).every(visit);
  };
  return visit(input);
}

/*** A field map may itself declare a `capability` field, whose value is then no string. */
function isCapabilityReference(value: unknown): value is BindingCapabilityReference {
  return isRecord(value) && typeof value.capability === 'string';
}
