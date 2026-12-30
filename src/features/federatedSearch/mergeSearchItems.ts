import type { BindingSearchIdentity, BindingSearchItem, BindingValue } from '@ankhorage/contracts';

import type { SearchPlan, SearchProviderState, SearchRecord } from '../../types/federatedSearch.js';

import { normalizeSearchText } from './normalizeSearchText.js';

interface Contribution {
  readonly priority: number;
  readonly provider: string;
  readonly record: SearchRecord;
}

interface Group {
  readonly contributions: Contribution[];
  readonly identity?: string;
}

/***
 * Merges the pages of every provider into one collection. Earlier continuation rounds come first,
 * then provider priority and provider-native order, so later pages never reorder existing items.
 */
export function mergeSearchItems(
  plan: SearchPlan,
  states: readonly SearchProviderState[],
): readonly BindingSearchItem[] {
  const ordered = states
    .flatMap((state, priority) =>
      state.pages.map((page) => ({
        page,
        priority,
        provider: plan.providers.at(priority)?.provider.id ?? '',
      })),
    )
    .sort((left, right) => left.page.round - right.page.round || left.priority - right.priority);
  const identified = new Map<string, Group>();
  const groups: Group[] = [];

  for (const { page, priority, provider } of ordered) {
    for (const record of page.records) {
      const identity = readIdentity(record, plan.identity);
      const contribution = { priority, provider, record };
      const existing = identity === undefined ? undefined : identified.get(identity);
      if (existing !== undefined) {
        existing.contributions.push(contribution);
        continue;
      }
      const group = { contributions: [contribution], identity };
      groups.push(group);
      if (identity !== undefined) identified.set(identity, group);
    }
  }

  return groups.map(createItem);
}

/*** Reads the normalized identity of a record; a record without one never merges. */
function readIdentity(record: SearchRecord, identity: BindingSearchIdentity): string | undefined {
  const value = record[identity.field];
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const normalized = normalizeSearchText(String(value), identity.normalize);
  return normalized.length === 0 ? undefined : normalized;
}

/*** Lets the highest priority supply each field; others only fill missing or null fields. */
function createItem({ contributions, identity }: Group): BindingSearchItem {
  const ranked = [...contributions].sort((left, right) => left.priority - right.priority);
  const value = new Map<string, BindingValue>();
  for (const { record } of ranked) {
    for (const [name, field] of Object.entries(record)) {
      const current = value.get(name);
      if (current === undefined || current === null) value.set(name, field);
    }
  }
  return {
    sources: [...new Set(ranked.map(({ provider }) => provider))],
    value: Object.fromEntries(value),
    ...(identity === undefined ? {} : { identity }),
  };
}
