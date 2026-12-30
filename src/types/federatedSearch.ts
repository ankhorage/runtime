import type {
  ApiDefinitionRegistry,
  BindingEventCollectionInvocationErrorDetail,
  BindingSearchIdentity,
  BindingSearchProvider,
  BindingValue,
  ComponentEventDto,
  DataSourceDiagnostic,
  UiNode,
} from '@ankhorage/contracts';

import type { RuntimeCapabilityExecutor } from '../runtimeBindings.js';

/*** One projected provider record with the fields declared by its provider. */
export type SearchRecord = Readonly<Record<string, BindingValue>>;

/*** The capability boundary of one dispatch that runs or continues a search. */
export interface SearchPort {
  readonly diagnostics: DataSourceDiagnostic[];
  readonly apis?: ApiDefinitionRegistry;
  readonly event?: ComponentEventDto<string, object>;
  readonly executeCapability?: RuntimeCapabilityExecutor;
  readonly node?: UiNode;
  readonly write: (value: BindingValue) => void;
}

/*** One selected provider with the input that stays stable across its pages. */
export interface SearchProviderPlan {
  readonly input: Readonly<Record<string, BindingValue>>;
  readonly provider: BindingSearchProvider;
  readonly unsupportedFilter: boolean;
}

/*** A committed, classified query: its identity and the providers it selects in priority order. */
export interface SearchPlan {
  readonly identity: BindingSearchIdentity;
  readonly providers: readonly SearchProviderPlan[];
  readonly query: string;
  readonly queryId: string;
  readonly ruleId: string;
}

/*** Records of one successful provider page and the continuation round that requested it. */
interface SearchPage {
  readonly records: readonly SearchRecord[];
  readonly round: number;
}

/*** The retained paging state of one provider of the current query. */
export interface SearchProviderState {
  readonly hasMore: boolean;
  readonly pages: readonly SearchPage[];
  readonly status: 'error' | 'loading' | 'skipped' | 'success';
  /*** Value of the next page request; a failed page keeps it for an explicit retry. */
  readonly continuation?: BindingValue;
  readonly error?: BindingEventCollectionInvocationErrorDetail;
}

/*** The outcome of one provider page request. */
export type SearchPageResponse =
  | {
      readonly hasMore: boolean;
      readonly ok: true;
      readonly records: readonly SearchRecord[];
      readonly continuation?: BindingValue;
    }
  | { readonly ok: false; readonly error?: BindingEventCollectionInvocationErrorDetail };

/*** Federated searches of one renderer scope, retained per result slot. */
export interface SearchSessions {
  /*** Requests the next page of every provider of the slot's search that has one. */
  continueAsync(slot: string, port: SearchPort): Promise<void>;
  /*** Cancels every search and forgets its state. */
  dispose(): void;
  /*** Commits a query; `undefined` clears the slot's search and publishes the idle result. */
  searchAsync(args: {
    readonly plan: SearchPlan | undefined;
    readonly port: SearchPort;
    readonly query: string;
    readonly slot: string;
  }): Promise<void>;
}
