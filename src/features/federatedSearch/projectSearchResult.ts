import type {
  BindingSearchProviderOutcome,
  BindingSearchResult,
  BindingValue,
} from '@ankhorage/contracts';

import type { SearchPlan, SearchProviderState } from '../../types/federatedSearch.js';

import { mergeSearchItems } from './mergeSearchItems.js';

/*** Projects the retained provider states, in priority order, into the public search result. */
export function projectSearchResult(
  plan: SearchPlan,
  states: readonly SearchProviderState[],
): BindingValue {
  const items = mergeSearchItems(plan, states);
  const providers = states.map((state, index) =>
    createOutcome(plan.providers.at(index)?.provider.id ?? '', state),
  );
  return toSlotValue({
    hasMore: providers.some((provider) => provider.hasMore),
    items,
    providers,
    query: plan.query,
    queryId: plan.queryId,
    ruleId: plan.ruleId,
    status: resolveStatus(providers, items.length),
  });
}

/*** Aggregates provider states: partial when only some settled providers succeeded. */
function resolveStatus(
  providers: readonly BindingSearchProviderOutcome[],
  itemCount: number,
): BindingSearchResult['status'] {
  if (providers.some(({ status }) => status === 'loading')) return 'loading';
  const succeeded = providers.filter(({ status }) => status === 'success' || status === 'empty');
  if (succeeded.length === 0) return 'error';
  if (succeeded.length < providers.length) return 'partial';
  return itemCount === 0 ? 'empty' : 'success';
}

/*** Creates the public outcome of one provider. */
function createOutcome(provider: string, state: SearchProviderState): BindingSearchProviderOutcome {
  const { error, hasMore, pages, status } = state;
  if (status === 'skipped')
    return { hasMore: false, provider, reason: 'unsupported-filter', status };
  if (status === 'error')
    return { hasMore, provider, status, ...(error === undefined ? {} : { error }) };
  if (status === 'loading') return { hasMore, provider, status };
  const hasRecords = pages.some(({ records }) => records.length > 0);
  return { hasMore, provider, status: hasRecords ? 'success' : 'empty' };
}

/*** Converts the published result to the Runtime binding-value representation. */
function toSlotValue(result: BindingSearchResult): BindingValue {
  return {
    ...result,
    items: result.items.map((item) => ({ ...item })),
    providers: result.providers.map(toOutcomeSlotValue),
  };
}

/*** Converts one provider outcome, including its optional public error detail. */
function toOutcomeSlotValue(outcome: BindingSearchProviderOutcome): BindingValue {
  const { hasMore, provider, status } = outcome;
  if (outcome.status === 'skipped') return { hasMore, provider, reason: outcome.reason, status };
  if (outcome.status !== 'error' || outcome.error === undefined)
    return { hasMore, provider, status };
  return { error: { ...outcome.error }, hasMore, provider, status };
}
