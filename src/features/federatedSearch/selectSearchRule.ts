import type { BindingSearchRule } from '@ankhorage/contracts';

import { normalizeSearchText } from './normalizeSearchText.js';

/*** Classifies a committed query by the first rule whose whole normalized query matches. */
export function selectSearchRule(
  query: string,
  rules: readonly BindingSearchRule[],
): undefined | { readonly query: string; readonly rule: BindingSearchRule } {
  for (const rule of rules) {
    const normalized = normalizeSearchText(query, rule.normalize);
    if (normalized.trim().length === 0) continue;
    if (rule.pattern === undefined || new RegExp(`^(?:${rule.pattern})$`, 'u').test(normalized))
      return { query: normalized, rule };
  }
  return undefined;
}
