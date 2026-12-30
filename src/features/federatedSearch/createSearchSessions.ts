import type {
  SearchPlan,
  SearchPort,
  SearchProviderPlan,
  SearchProviderState,
  SearchSessions,
} from '../../types/federatedSearch.js';

import { executeSearchPageAsync } from './executeSearchPageAsync.js';
import { projectSearchResult } from './projectSearchResult.js';

interface Session {
  readonly controller: AbortController;
  readonly plan: SearchPlan;
  round: number;
  states: readonly SearchProviderState[];
}

/***
 * Retains one search per result slot. A newer query, a filter change or a clear cancels the previous
 * search, whose late responses are discarded.
 */
export function createSearchSessions(): SearchSessions {
  const sessions = new Map<string, Session>();

  const cancel = (slot: string) => {
    sessions.get(slot)?.controller.abort();
    sessions.delete(slot);
  };

  return {
    async searchAsync({ plan, port, query, slot }) {
      if (plan === undefined) {
        cancel(slot);
        port.write({
          hasMore: false,
          items: [],
          providers: [],
          query,
          status: 'idle',
        });
        return;
      }
      const current = sessions.get(slot);
      if (current?.plan.queryId === plan.queryId && isLoading(current)) return;

      cancel(slot);
      const session: Session = {
        controller: new AbortController(),
        plan,
        round: 0,
        states: plan.providers.map(createInitialState),
      };
      sessions.set(slot, session);
      await requestPagesAsync(session, port, (state) => state.status === 'loading');
    },
    async continueAsync(slot, port) {
      const session = sessions.get(slot);
      if (session === undefined) return;
      const isContinuable = (state: SearchProviderState) =>
        state.status !== 'loading' && state.hasMore;
      if (!session.states.some(isContinuable)) return;
      session.round += 1;
      await requestPagesAsync(session, port, isContinuable);
    },
    dispose() {
      for (const slot of [...sessions.keys()]) cancel(slot);
    },
  };
}

/*** Skipped providers are never dispatched; every other provider starts loading its first page. */
function createInitialState({
  provider,
  unsupportedFilter,
}: SearchProviderPlan): SearchProviderState {
  const { pagination } = provider;
  return {
    continuation:
      pagination?.kind === 'page'
        ? pagination.start
        : pagination?.kind === 'offset'
          ? 0
          : undefined,
    hasMore: false,
    pages: [],
    status: unsupportedFilter ? 'skipped' : 'loading',
  };
}

/*** Whether any provider request of the session is still in flight. */
function isLoading({ states }: Session): boolean {
  return states.some(({ status }) => status === 'loading');
}

/*** Requests one page from each selected provider independently and publishes every outcome. */
async function requestPagesAsync(
  session: Session,
  port: SearchPort,
  isSelected: (state: SearchProviderState) => boolean,
): Promise<void> {
  const { controller, plan, round } = session;
  const selected = session.states.flatMap((state, index) => (isSelected(state) ? [index] : []));
  session.states = session.states.map((state, index) =>
    selected.includes(index) ? { ...state, error: undefined, status: 'loading' } : state,
  );
  const publish = () => port.write(projectSearchResult(plan, session.states));
  publish();

  await Promise.all(
    selected.map(async (index) => {
      const providerPlan = plan.providers.at(index);
      if (providerPlan === undefined) return;
      const response = await executeSearchPageAsync({
        continuation: session.states.at(index)?.continuation,
        plan: providerPlan,
        port,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      session.states = session.states.map((state, position) => {
        if (position !== index) return state;
        if (!response.ok) {
          const hasMore = providerPlan.provider.pagination !== undefined;
          return { ...state, error: response.error, hasMore, status: 'error' };
        }
        return {
          continuation: response.continuation,
          hasMore: response.hasMore,
          pages: [...state.pages, { records: response.records, round }],
          status: 'success',
        };
      });
      publish();
    }),
  );
}
