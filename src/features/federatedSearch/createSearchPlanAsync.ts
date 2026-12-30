import type {
  BindingFederatedSearch,
  BindingSearchProvider,
  BindingValue,
  DataSourceDiagnostic,
} from '@ankhorage/contracts';

import {
  resolveBindingInputMap,
  resolveRuntimeBindingExpression,
  type RuntimeBindingResolutionContext,
} from '../../runtimeBindings.js';
import type { SearchPlan, SearchProviderPlan } from '../../types/federatedSearch.js';

import { selectSearchRule } from './selectSearchRule.js';

/***
 * Resolves the query and filters of one search and plans its providers. A blank or unmatched query
 * has no plan.
 */
export async function createSearchPlanAsync(
  search: BindingFederatedSearch,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<{ readonly plan: SearchPlan | undefined; readonly query: string }> {
  const value = await resolveRuntimeBindingExpression(search.query, context, diagnostics);
  const query = typeof value === 'string' ? value : '';
  const selection = selectSearchRule(query, search.rules);
  if (selection === undefined) return { plan: undefined, query };

  const filters = await resolveActiveFiltersAsync(search, context, diagnostics);
  const queryContext = {
    ...context,
    capabilityValues: { ...context.capabilityValues, 'runtime.search.query': selection.query },
  };
  const providers: SearchProviderPlan[] = [];
  for (const provider of selection.rule.providers) {
    providers.push(await planProviderAsync(provider, filters, queryContext, diagnostics));
  }

  return {
    plan: {
      identity: search.identity,
      providers,
      query: selection.query,
      queryId: JSON.stringify([selection.rule.id, selection.query, filters]),
      ruleId: selection.rule.id,
    },
    query: selection.query,
  };
}

/*** Keeps the filters that have a value, ordered by name so that equal filters identify equally. */
async function resolveActiveFiltersAsync(
  search: BindingFederatedSearch,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<readonly (readonly [string, BindingValue])[]> {
  const active: (readonly [string, BindingValue])[] = [];
  for (const [name, expression] of Object.entries(search.filters ?? {})) {
    const value = await resolveRuntimeBindingExpression(expression, context, diagnostics);
    if (value !== undefined && value !== null && value !== '') active.push([name, value]);
  }
  return active.sort(([left], [right]) => left.localeCompare(right));
}

/*** Maps the declared inputs and filters of one provider; a filter is never dropped or emulated. */
async function planProviderAsync(
  provider: BindingSearchProvider,
  filters: readonly (readonly [string, BindingValue])[],
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<SearchProviderPlan> {
  const supported = new Map(Object.entries(provider.filters ?? {}));
  if (filters.some(([name]) => !supported.has(name)))
    return { input: {}, provider, unsupportedFilter: true };

  const mapped = await resolveBindingInputMap(provider.input, context, diagnostics);
  const filterInput = filters.map(([name, value]) => [supported.get(name) ?? name, value] as const);
  return {
    input: {
      ...Object.fromEntries(Object.entries(mapped ?? {})),
      ...Object.fromEntries(filterInput),
    },
    provider,
    unsupportedFilter: false,
  };
}
